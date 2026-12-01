using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using InterviewPrep.Core.Interfaces.Services;
using InterviewPrep.Core.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using UglyToad.PdfPig;

namespace InterviewPrep.Infrastructure.Services;

/// <summary>
/// Extracts text from PDF files using PdfPig and parses structured Question & Ideal Answer pairs
/// via Gemini 2.0 Flash (with comprehensive heuristic regex fallback).
/// </summary>
public class PdfParserService : IPdfParserService
{
    private readonly HttpClient _httpClient;
    private readonly string? _apiKey;
    private readonly string _model;
    private readonly ILogger<PdfParserService> _logger;

    public PdfParserService(HttpClient httpClient, IConfiguration config, ILogger<PdfParserService> logger)
    {
        _httpClient = httpClient;
        _apiKey = config["Gemini:ApiKey"];
        _model = string.IsNullOrWhiteSpace(config["Gemini:Model"]) ? "gemini-3.8-flash" : config["Gemini:Model"]!;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task<List<QuestionModel>> ParsePdfAsync(
        Stream pdfStream,
        string? defaultCategory = null,
        string? defaultStatus = "InterviewMaPuchay")
    {
        var targetStatus = string.IsNullOrWhiteSpace(defaultStatus) ? "InterviewMaPuchay" : defaultStatus;
        var targetCategory = string.IsNullOrWhiteSpace(defaultCategory) || defaultCategory == "All" || defaultCategory == "All Categories"
            ? null
            : defaultCategory;

        // 1. Extract text from PDF stream using PdfPig
        var fullTextBuilder = new StringBuilder();
        try
        {
            using var pdfDoc = PdfDocument.Open(pdfStream);
            foreach (var page in pdfDoc.GetPages())
            {
                var text = page.Text;
                if (!string.IsNullOrWhiteSpace(text))
                {
                    fullTextBuilder.AppendLine(text);
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to extract text from PDF document.");
            throw new InvalidOperationException("Failed to read PDF content. Please ensure the file is a valid readable PDF.", ex);
        }

        var fullText = fullTextBuilder.ToString().Trim();
        if (string.IsNullOrWhiteSpace(fullText))
        {
            throw new InvalidOperationException("The uploaded PDF contains no extractable text (it might be scanned images).");
        }

        _logger.LogInformation("Successfully extracted {Length} characters of text from PDF.", fullText.Length);

        // 2. Attempt AI parsing with Gemini only if a valid real key is provided
        bool hasValidGeminiKey = !string.IsNullOrWhiteSpace(_apiKey) &&
                                 !_apiKey.StartsWith("YOUR_", StringComparison.OrdinalIgnoreCase);

        if (hasValidGeminiKey)
        {
            try
            {
                var aiQuestions = await ParseWithGeminiAsync(fullText, targetCategory, targetStatus);
                if (aiQuestions.Count > 0)
                {
                    return aiQuestions;
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Gemini parsing failed or timed out. Falling back to heuristic regex parser.");
            }
        }

        // 3. Fallback to robust heuristic Regex parser
        return ParseWithRegex(fullText, targetCategory, targetStatus);
    }

    private async Task<List<QuestionModel>> ParseWithGeminiAsync(string text, string? defaultCategory, string defaultStatus)
    {
        var sampleText = text.Length > 24000 ? text.Substring(0, 24000) : text;

        var systemPrompt = @"
You are an expert technical interviewer and document analyzer.
Extract all interview questions and their answers from the provided document text into structured JSON.
Rules:
- For each Q&A item, extract the exact question and its ideal/expected answer.
- Assign an appropriate technical category (e.g. CSharp, OOPs, ASPNETCore, WebAPI, SQLServer, EntityFrameworkCore, LINQ, ReactJS, JavaScript, HTMLCSS, Authentication, JWT, HRCommunication).
- Assign difficultyLevel: 'Easy', 'Medium', or 'Hard'.
- Set practiceStatus to the requested default status.
- Return ONLY valid JSON array with no extra markdown or prose.

JSON Format:
[
  {
    ""questionText"": ""string"",
    ""idealAnswer"": ""string"",
    ""category"": ""string"",
    ""difficultyLevel"": ""string"",
    ""practiceStatus"": ""string"",
    ""questionType"": ""Theory"",
    ""tags"": ""string""
  }
]";

        var prompt = $@"
Default Category: {defaultCategory ?? "Detect from question"}
Default Status: {defaultStatus}

Document Content:
---
{sampleText}
---

Extract all questions and answers now into JSON array format:";

        var requestBody = new
        {
            contents = new[]
            {
                new { role = "user", parts = new[] { new { text = systemPrompt + "\n\n" + prompt } } }
            },
            generationConfig = new
            {
                temperature = 0.2,
                responseMimeType = "application/json"
            }
        };

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/{_model}:generateContent?key={_apiKey}";
        var json = JsonSerializer.Serialize(requestBody);
        var content = new StringContent(json, Encoding.UTF8, "application/json");

        var response = await _httpClient.PostAsync(url, content);
        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Gemini API call failed with status: {StatusCode}", response.StatusCode);
            return new List<QuestionModel>();
        }

        var responseJson = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(responseJson);
        var candidateText = doc.RootElement
            .GetProperty("candidates")[0]
            .GetProperty("content")
            .GetProperty("parts")[0]
            .GetProperty("text")
            .GetString() ?? "[]";

        var questions = JsonSerializer.Deserialize<List<QuestionModel>>(candidateText,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new List<QuestionModel>();

        foreach (var q in questions)
        {
            if (string.IsNullOrWhiteSpace(q.PracticeStatus)) q.PracticeStatus = defaultStatus;
            if (!string.IsNullOrWhiteSpace(defaultCategory)) q.Category = defaultCategory;
            if (string.IsNullOrWhiteSpace(q.Category)) q.Category = DetectCategory(q.QuestionText, defaultCategory);
            if (string.IsNullOrWhiteSpace(q.DifficultyLevel)) q.DifficultyLevel = "Medium";
            if (string.IsNullOrWhiteSpace(q.QuestionType)) q.QuestionType = "Theory";
        }

        return questions;
    }

    private static List<QuestionModel> ParseWithRegex(string text, string? defaultCategory, string defaultStatus)
    {
        var questions = new List<QuestionModel>();
        var seenQuestions = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        void AddQuestion(string qText, string? aText, string? explicitCategory = null)
        {
            qText = CleanText(qText);
            aText = CleanText(aText);

            if (string.IsNullOrWhiteSpace(qText) || qText.Length < 4) return;
            if (seenQuestions.Contains(qText)) return;
            seenQuestions.Add(qText);

            var cat = explicitCategory ?? DetectCategory(qText + " " + aText, defaultCategory);

            questions.Add(new QuestionModel
            {
                QuestionText    = qText,
                IdealAnswer     = string.IsNullOrWhiteSpace(aText) ? null : aText,
                Category        = cat,
                DifficultyLevel = "Medium",
                PracticeStatus  = defaultStatus,
                QuestionType    = "Theory",
                Tags            = $"{cat},PDFImport"
            });
        }

        // ── Strategy 1: Script style: #1The Request Pipeline[🎙]? INTERVIEWER SCRIPT:"..." ──
        var scriptPattern = @"#(\d+)\s*([^\r\n🎙""#]+?)\s*(?:🎙\s*INTERVIEWER SCRIPT:|\bINTERVIEWER SCRIPT:)\s*""(.*?)""";
        var scriptMatches = Regex.Matches(text, scriptPattern, RegexOptions.Singleline | RegexOptions.IgnoreCase);

        foreach (Match m in scriptMatches)
        {
            var rawTitle = m.Groups[2].Value.Trim();
            var answer = m.Groups[3].Value.Trim();

            string qText;
            if (rawTitle.Contains(" vs ", StringComparison.OrdinalIgnoreCase))
            {
                qText = $"What is the difference between {rawTitle}?";
            }
            else if (rawTitle.StartsWith("What ", StringComparison.OrdinalIgnoreCase) ||
                     rawTitle.StartsWith("How ", StringComparison.OrdinalIgnoreCase) ||
                     rawTitle.StartsWith("Explain ", StringComparison.OrdinalIgnoreCase))
            {
                qText = rawTitle.EndsWith("?") ? rawTitle : rawTitle + "?";
            }
            else
            {
                qText = $"Explain {rawTitle}.";
            }

            AddQuestion(qText, answer);
        }

        // ── Strategy 2: Q&A style: Q1What is Entity Framework Core?"..." ──
        var qaPattern = @"\bQ(\d+)\s*([^""\r\n]+?\?)\s*""(.*?)""";
        var qaMatches = Regex.Matches(text, qaPattern, RegexOptions.Singleline | RegexOptions.IgnoreCase);

        foreach (Match m in qaMatches)
        {
            var qText = m.Groups[2].Value.Trim();
            var answer = m.Groups[3].Value.Trim();
            AddQuestion(qText, answer);
        }

        // ── Strategy 3: Numbered questions with question marks, e.g. "1. What is React?..." or "1What is Scope?..." ──
        if (questions.Count == 0)
        {
            var numberedPattern = @"(?:\b|^)(\d{1,3})[.\s]*\s*([A-Z][^\r\n?]+?\?)(.+?)(?=(?:\b\d{1,3}[.\s]*\s*[A-Z][^\r\n?]+?\?)|\Z)";
            var numMatches = Regex.Matches(text, numberedPattern, RegexOptions.Singleline);
            foreach (Match m in numMatches)
            {
                var qText = m.Groups[2].Value.Trim();
                var aText = m.Groups[3].Value.Trim();
                if (qText.Length >= 6)
                {
                    AddQuestion(qText, aText);
                }
            }
        }

        // ── Strategy 4: Standard Question / Answer markers (Q: / Ans: or Question: / Answer:) ──
        if (questions.Count == 0)
        {
            var stdPattern = @"(?:Q(?:uestion)?\s*[\d.:]*\s*[:.-]?\s*|\b\d{1,3}\.\s+)(.*?)(?:\n\s*(?:Ans(?:wer)?\s*[:.-]|A\s*[:.-])\s*)(.*?)(?=(?:\n\s*(?:Q(?:uestion)?\s*[\d.:]*|\b\d{1,3}\.)|\Z))";
            var stdMatches = Regex.Matches(text, stdPattern, RegexOptions.Singleline | RegexOptions.IgnoreCase);
            foreach (Match match in stdMatches)
            {
                var qText = match.Groups[1].Value.Trim();
                var aText = match.Groups[2].Value.Trim();
                AddQuestion(qText, aText);
            }
        }

        // ── Strategy 5: Fallback line-by-line question detection ──
        if (questions.Count == 0)
        {
            var lines = text.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
            string? currentQ = null;
            var currentA = new StringBuilder();

            foreach (var rawLine in lines)
            {
                var line = rawLine.Trim();
                bool isQuestion = line.EndsWith("?") ||
                    line.StartsWith("What ", StringComparison.OrdinalIgnoreCase) ||
                    line.StartsWith("How ", StringComparison.OrdinalIgnoreCase) ||
                    line.StartsWith("Explain ", StringComparison.OrdinalIgnoreCase) ||
                    line.StartsWith("Difference between", StringComparison.OrdinalIgnoreCase) ||
                    line.StartsWith("Why ", StringComparison.OrdinalIgnoreCase) ||
                    line.StartsWith("Can ", StringComparison.OrdinalIgnoreCase);

                if (isQuestion && line.Length > 5)
                {
                    if (currentQ != null)
                    {
                        AddQuestion(currentQ, currentA.ToString());
                        currentA.Clear();
                    }
                    currentQ = line;
                }
                else if (currentQ != null)
                {
                    currentA.AppendLine(line);
                }
            }

            if (currentQ != null)
            {
                AddQuestion(currentQ, currentA.ToString());
            }
        }

        return questions;
    }

    private static string DetectCategory(string text, string? defaultCategory)
    {
        if (!string.IsNullOrWhiteSpace(defaultCategory) &&
            defaultCategory != "All" &&
            defaultCategory != "All Categories")
        {
            return defaultCategory;
        }

        if (Regex.IsMatch(text, @"\b(React|useMemo|useCallback|useState|useEffect|JSX|Virtual DOM|Component|Props|State)\b", RegexOptions.IgnoreCase))
            return "ReactJS";

        if (Regex.IsMatch(text, @"\b(JavaScript|var|let|const|Hoisting|Closure|Promise|Event Loop|Arrow Function)\b", RegexOptions.IgnoreCase))
            return "JavaScript";

        if (Regex.IsMatch(text, @"\b(SQL|Index|Table|Stored Procedure|Trigger|Execution Plan|Clustered|Deadlock|Normalization)\b", RegexOptions.IgnoreCase))
            return "SQLServer";

        if (Regex.IsMatch(text, @"\b(Entity Framework|EF Core|DbContext|DbSet|AsNoTracking|Migration|Code First|Database First)\b", RegexOptions.IgnoreCase))
            return "EntityFrameworkCore";

        if (Regex.IsMatch(text, @"\b(LINQ|IEnumerable|IQueryable|SelectMany|ToList|ToListAsync)\b", RegexOptions.IgnoreCase))
            return "LINQ";

        if (Regex.IsMatch(text, @"\b(ASP\.NET|Middleware|Pipeline|Kestrel|Dependency Injection|Service Lifetime|Scoped|Transient|Singleton)\b", RegexOptions.IgnoreCase))
            return "ASPNETCore";

        if (Regex.IsMatch(text, @"\b(JWT|JSON Web Token|Token Rotation|Authentication|Authorization|Claim|Bearer|Refresh Token|Cookie|Session)\b", RegexOptions.IgnoreCase))
            return "Authentication";

        if (Regex.IsMatch(text, @"\b(Web API|IActionResult|ActionResult|Swagger|OpenAPI|HTTP Status|CORS|API Versioning)\b", RegexOptions.IgnoreCase))
            return "WebAPI";

        if (Regex.IsMatch(text, @"\b(Class|Interface|Inheritance|Polymorphism|Encapsulation|Abstraction|OOP|Design Pattern|Repository Pattern|CQRS)\b", RegexOptions.IgnoreCase))
            return "OOPs";

        return "CSharp";
    }

    private static string CleanText(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return string.Empty;
        var text = input.Trim();

        // Strip leading/trailing matching quotes
        if (text.StartsWith("\"") && text.EndsWith("\"") && text.Length > 2)
        {
            text = text.Substring(1, text.Length - 2).Trim();
        }

        return text;
    }
}
