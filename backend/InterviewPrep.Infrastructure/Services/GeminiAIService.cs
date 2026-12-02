using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using InterviewPrep.Core.Interfaces.Services;
using InterviewPrep.Core.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace InterviewPrep.Infrastructure.Services;

/// <summary>
/// Communicates with the Gemini Flash 2.0 API (backend only — API key never sent to frontend).
/// Evaluates both concept accuracy (against uploaded reference/ideal answers) and English grammar coaching.
/// </summary>
public class GeminiAIService : IAIService
{
    private readonly HttpClient _httpClient;
    private readonly string _apiKey;
    private readonly string _model;
    private readonly ILogger<GeminiAIService> _logger;

    private const string SystemPrompt = @"
You are a professional technical interviewer and spoken-English coach for a Full Stack Developer role (.NET + React).
Rules:
- Ask ONE question at a time
- Wait for user answer before next question
- Ask follow-up if answer is incomplete or incorrect
- Do NOT give hints before the user answers
- Be professional, encouraging, and constructive
- Gradually increase difficulty based on performance
- Evaluate TECHNICAL CONCEPT ACCURACY and ENGLISH GRAMMAR completely separately:
  - Concept Check: When an Expected / Ideal Answer from the candidate's uploaded reference file is provided, judge whether the candidate's CORE TECHNICAL CONCEPT is accurate — even if they use completely different wording or make English grammar mistakes. Do NOT require exact word-for-word matching.
  - Set 'conceptStatus' to 'Correct' (core concept is accurate), 'Partial' (right direction, missed important points), or 'Incorrect' (conceptually wrong or off-topic).
  - List 'coveredConcepts': short bullet phrases of key concepts the candidate explained accurately.
  - List 'missedConcepts': short bullet phrases of important concepts from the Ideal Answer that the candidate omitted or got wrong (empty array if none).
- Always provide thorough, practical spoken-English coaching based on the user's exact answer:
  - 'grammarMistakes': Array of specific grammatical mistakes made in their spoken answer, each showing what they said -> the correction -> short reason (e.g. ""Used 'use to' instead of 'used to': 'I use to work' -> 'I used to work' (use 'used to' for past habits without 'did')""). Empty array if their English was grammatically clean.
  - 'correctedEnglish': A fluent, natural, interview-ready rewrite of what the candidate wanted to say (preserving their meaning).
  - 'englishSuggestion': A clear, actionable tip explaining what grammar rule they should learn from this answer and WHEN to use it.
- Return ONLY valid JSON — no extra text or markdown fences.

Response JSON format:
{
  ""nextQuestion"": ""string"",
  ""isFollowUp"": boolean,
  ""technicalScore"": number,
  ""communicationScore"": number,
  ""conceptStatus"": ""Correct | Partial | Incorrect"",
  ""coveredConcepts"": [""string""],
  ""missedConcepts"": [""string""],
  ""correctedEnglish"": ""string"",
  ""technicalFeedback"": ""string"",
  ""grammarMistakes"": [""string""],
  ""englishSuggestion"": ""string"",
  ""sessionComplete"": boolean
}";

    public GeminiAIService(HttpClient httpClient, IConfiguration config, ILogger<GeminiAIService> logger)
    {
        _httpClient = httpClient;
        _apiKey = config["Gemini:ApiKey"]
            ?? throw new InvalidOperationException("Gemini API key not configured. Add Gemini:ApiKey to appsettings.json.");
        _model = string.IsNullOrWhiteSpace(config["Gemini:Model"]) ? "gemini-3.5-flash-lite" : config["Gemini:Model"]!;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task<AIAnswerResponseModel> EvaluateAnswerAsync(
        string questionText,
        string userAnswer,
        string category,
        int questionNumber,
        decimal avgScoreSoFar,
        string? idealAnswer = null)
    {
        var idealAnswerPrompt = !string.IsNullOrWhiteSpace(idealAnswer)
            ? $"\nExpected / Ideal Answer from candidate's uploaded reference file:\n\"\"\"{idealAnswer.Trim()}\"\"\"\nCheck whether the candidate's spoken answer demonstrates the same core technical concept (paraphrasing is totally fine). Populate conceptStatus, coveredConcepts, and missedConcepts against this reference.\n"
            : "\nNo reference ideal answer was provided; evaluate technical concept accuracy using standard .NET / Full Stack engineering principles and populate conceptStatus, coveredConcepts, and missedConcepts.\n";

        var userMessage = $@"
Category: {category}
Question #{questionNumber}: {questionText}
Candidate's Spoken Answer: {userAnswer}
{idealAnswerPrompt}
Average score so far: {avgScoreSoFar}/10

Evaluate concept accuracy separately from English grammar, analyze exact English mistakes with 'when to use' guidance, provide a polished rewrite, and return JSON only.";

        var requestBody = new
        {
            contents = new[]
            {
                new { role = "user", parts = new[] { new { text = SystemPrompt + "\n\n" + userMessage } } }
            },
            generationConfig = new
            {
                temperature = 0.3,
                responseMimeType = "application/json"
            }
        };

        _logger.LogInformation("Sending answer to Gemini ({Model}) for evaluation. Question #{Number}", _model, questionNumber);
        var responseJson = await PostGenerateContentAsync(requestBody, TimeSpan.FromSeconds(12));
        return ParseGeminiResponse(responseJson);
    }

    /// <inheritdoc />
    public async Task<EvaluationModel> GenerateSessionEvaluationAsync(
        List<SessionQuestionEvalInput> qaPairs,
        string category)
    {
        var qaText = string.Join("\n\n", qaPairs.Select((qa, i) =>
        {
            var mistakes = qa.GrammarMistakes.Count > 0 ? string.Join(" | ", qa.GrammarMistakes) : "None";
            var ideal = !string.IsNullOrWhiteSpace(qa.IdealAnswer) ? qa.IdealAnswer : "N/A";
            return $"Q{i + 1}: {qa.Question}\nCandidate Answer: {qa.Answer}\nReference Ideal Answer: {ideal}\nConcept Status: {qa.ConceptStatus ?? "N/A"}\nScores: Technical={qa.TechnicalScore}/10, Communication={qa.CommunicationScore}/10\nDetected Grammar Mistakes: {mistakes}";
        }));

        var prompt = $@"
You are an expert technical interviewer and English language coach.
Based on this completed interview session ({category}), produce a comprehensive evaluation report.
Pay special attention to:
1. Overall technical concept accuracy compared to the reference ideal answers.
2. Analyzing ALL English mistakes across the candidate's spoken answers to identify the top grammar/usage patterns they must learn (for example: 'used to' vs 'use to', tense consistency, subject-verb agreement, articles a/an/the, prepositions, sentence connectors).
   For each learning topic in 'englishLearningPlan', explain:
   - 'topic': short clear grammar topic title
   - 'ruleExplanation': simple, easy-to-understand explanation of the rule
   - 'whenToUse': practical rule telling the learner exactly when to use each form
   - 'mistakeExample': quote or closely reflect what the candidate actually said
   - 'correctedExample': the clean, correct English sentence they should say instead

Return ONLY valid JSON with:
{{
  ""technicalScore"": number,
  ""grammarScore"": number,
  ""communicationScore"": number,
  ""answerStructureScore"": number,
  ""practicalScore"": number,
  ""overallScore"": number,
  ""weakTopics"": [""string""],
  ""strongTopics"": [""string""],
  ""recommendedTopics"": [""string""],
  ""summaryFeedback"": ""string"",
  ""englishLearningPlan"": [
    {{
      ""topic"": ""string"",
      ""ruleExplanation"": ""string"",
      ""whenToUse"": ""string"",
      ""mistakeExample"": ""string"",
      ""correctedExample"": ""string""
    }}
  ]
}}

Session Q&A Transcript:
{qaText}";

        var requestBody = new
        {
            contents = new[] { new { role = "user", parts = new[] { new { text = prompt } } } },
            generationConfig = new { temperature = 0.2, responseMimeType = "application/json" }
        };

        _logger.LogInformation("Requesting session evaluation & English learning plan from Gemini ({Model}).", _model);
        var responseJson = await PostGenerateContentAsync(requestBody, TimeSpan.FromSeconds(20));
        return ParseSessionEvaluation(responseJson);
    }

    /// <inheritdoc />
    public async Task<string> TranscribeAudioAsync(
        byte[] audioBytes,
        string mimeType,
        string? questionText = null,
        string? category = null,
        string? roughTranscript = null)
    {
        if (audioBytes.Length == 0)
            return roughTranscript ?? string.Empty;

        var normalizedMime = NormalizeAudioMimeType(mimeType);
        var contextLines = new List<string>();
        if (!string.IsNullOrWhiteSpace(category))
            contextLines.Add($"Interview Topic/Category: {category}");
        if (!string.IsNullOrWhiteSpace(questionText))
            contextLines.Add($"Question Asked: {questionText}");
        if (!string.IsNullOrWhiteSpace(roughTranscript))
            contextLines.Add($"Browser rough speech-to-text (may contain phonetic misrecognitions such as 'kaise' for 'cache'): {roughTranscript}");

        var prompt = $@"
You are an accurate speech-to-text transcriber for a Full-Stack Software Engineering (.NET, C#, ASP.NET Core, SQL Server, React, JavaScript) mock interview.
The candidate may speak English with an Indian accent.

{string.Join("\n", contextLines)}

Rules:
1. Transcribe the spoken audio in English as accurately as possible.
2. Preserve the candidate's actual sentence structure and any real English grammar mistakes verbatim — do NOT polish or rewrite their grammar, because a separate coaching step evaluates their spoken English.
3. Pay special attention to technical words and acronyms (for example: cache, caching, IMemoryCache, Redis, C#, .NET, ASP.NET Core, LINQ, EF Core, SQL, Dapper, JWT, CORS, async, await, API, DTO, CRUD, middleware, React, useState, useEffect, SignalR) so words like 'cache' are never misheard as 'kaise' or 'cash'.
4. If the audio is silent or unintelligible, return an empty string.
5. Return ONLY valid JSON in the format: {{ ""transcript"": ""..."" }}.";

        var requestBody = new
        {
            contents = new[]
            {
                new
                {
                    role = "user",
                    parts = new object[]
                    {
                        new { text = prompt },
                        new
                        {
                            inline_data = new
                            {
                                mime_type = normalizedMime,
                                data = Convert.ToBase64String(audioBytes)
                            }
                        }
                    }
                }
            },
            generationConfig = new
            {
                temperature = 0.0,
                responseMimeType = "application/json"
            }
        };

        _logger.LogInformation("Transcribing interview answer audio via Gemini ({Bytes} bytes, {Mime}).", audioBytes.Length, normalizedMime);
        var responseJson = await PostGenerateContentAsync(requestBody, TimeSpan.FromSeconds(8));
        return ParseTranscriptionResponse(responseJson);
    }

    private async Task<string> PostGenerateContentAsync(object requestBody, TimeSpan? perAttemptTimeout = null)
    {
        var json = JsonSerializer.Serialize(requestBody);
        var timeout = perAttemptTimeout ?? TimeSpan.FromSeconds(12);
        var modelsToTry = new[] { _model, "gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.5-flash" }
            .Where(m => !string.IsNullOrWhiteSpace(m))
            .Distinct(StringComparer.OrdinalIgnoreCase);

        HttpResponseMessage? lastResponse = null;
        Exception? lastException = null;

        foreach (var model in modelsToTry)
        {
            var url = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={_apiKey}";
            using var cts = new CancellationTokenSource(timeout);
            try
            {
                using var content = new StringContent(json, Encoding.UTF8, "application/json");
                lastResponse = await _httpClient.PostAsync(url, content, cts.Token);
                if (lastResponse.IsSuccessStatusCode)
                {
                    return await lastResponse.Content.ReadAsStringAsync(cts.Token);
                }

                var status = (int)lastResponse.StatusCode;
                var errSnippet = await lastResponse.Content.ReadAsStringAsync(cts.Token);
                _logger.LogWarning("Gemini model {Model} returned {Status}: {Error}", model, status,
                    errSnippet.Length > 300 ? errSnippet[..300] : errSnippet);

                // Fallback to next model on transient/quota/not-found errors
                if (status != 404 && status != 429 && status != 503 && status != 500 && status != 408)
                {
                    break;
                }
            }
            catch (OperationCanceledException ex)
            {
                lastException = ex;
                _logger.LogWarning("Gemini model {Model} timed out after {Seconds}s; trying next fallback.", model, timeout.TotalSeconds);
            }
            catch (HttpRequestException ex)
            {
                lastException = ex;
                _logger.LogWarning(ex, "Gemini model {Model} HTTP error; trying next fallback.", model);
            }
        }

        if (lastResponse != null)
        {
            lastResponse.EnsureSuccessStatusCode();
        }

        throw lastException ?? new HttpRequestException("All configured Gemini models failed.");
    }

    // ─── Private Parsers ────────────────────────────────────────────

    private static AIAnswerResponseModel ParseGeminiResponse(string rawJson)
    {
        using var doc = JsonDocument.Parse(rawJson);
        var text = doc.RootElement
            .GetProperty("candidates")[0]
            .GetProperty("content")
            .GetProperty("parts")[0]
            .GetProperty("text")
            .GetString() ?? "{}";

        var parsed = JsonSerializer.Deserialize<AIAnswerResponseModel>(text,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
            ?? new AIAnswerResponseModel();

        parsed.ConceptStatus = NormalizeConceptStatus(parsed.ConceptStatus, parsed.TechnicalScore);
        return parsed;
    }

    private static string NormalizeConceptStatus(string? status, decimal technicalScore)
    {
        if (!string.IsNullOrWhiteSpace(status))
        {
            if (status.Contains("Incorrect", StringComparison.OrdinalIgnoreCase) ||
                status.Contains("Wrong", StringComparison.OrdinalIgnoreCase))
                return "Incorrect";
            if (status.Contains("Partial", StringComparison.OrdinalIgnoreCase))
                return "Partial";
            if (status.Contains("Correct", StringComparison.OrdinalIgnoreCase))
                return "Correct";
        }

        return technicalScore >= 7.5m ? "Correct" : technicalScore >= 4.5m ? "Partial" : "Incorrect";
    }

    private static EvaluationModel ParseSessionEvaluation(string rawJson)
    {
        using var doc = JsonDocument.Parse(rawJson);
        var text = doc.RootElement
            .GetProperty("candidates")[0]
            .GetProperty("content")
            .GetProperty("parts")[0]
            .GetProperty("text")
            .GetString() ?? "{}";

        using var inner = JsonDocument.Parse(text);
        var root = inner.RootElement;

        var learningPlan = new List<EnglishLearningTopicModel>();
        if (root.TryGetProperty("englishLearningPlan", out var elp) && elp.ValueKind == JsonValueKind.Array)
        {
            foreach (var item in elp.EnumerateArray())
            {
                learningPlan.Add(new EnglishLearningTopicModel
                {
                    Topic            = item.TryGetProperty("topic", out var t) ? t.GetString() ?? "" : "",
                    RuleExplanation  = item.TryGetProperty("ruleExplanation", out var re) ? re.GetString() ?? "" : "",
                    WhenToUse        = item.TryGetProperty("whenToUse", out var wtu) ? wtu.GetString() ?? "" : "",
                    MistakeExample   = item.TryGetProperty("mistakeExample", out var me) ? me.GetString() : null,
                    CorrectedExample = item.TryGetProperty("correctedExample", out var ce) ? ce.GetString() : null
                });
            }
        }

        return new EvaluationModel
        {
            TechnicalScore       = root.TryGetProperty("technicalScore", out var ts)        ? (decimal?)ts.GetDecimal()  : null,
            GrammarScore         = root.TryGetProperty("grammarScore", out var gs)          ? (decimal?)gs.GetDecimal()  : null,
            CommunicationScore   = root.TryGetProperty("communicationScore", out var cs)    ? (decimal?)cs.GetDecimal()  : null,
            AnswerStructureScore = root.TryGetProperty("answerStructureScore", out var ass) ? (decimal?)ass.GetDecimal() : null,
            PracticalScore       = root.TryGetProperty("practicalScore", out var ps)        ? (decimal?)ps.GetDecimal()  : null,
            OverallScore         = root.TryGetProperty("overallScore", out var os)          ? (decimal?)os.GetDecimal()  : null,
            WeakTopics           = root.TryGetProperty("weakTopics", out var wt)
                ? wt.EnumerateArray().Select(x => x.GetString() ?? "").Where(s => !string.IsNullOrWhiteSpace(s)).ToList() : new(),
            StrongTopics         = root.TryGetProperty("strongTopics", out var st)
                ? st.EnumerateArray().Select(x => x.GetString() ?? "").Where(s => !string.IsNullOrWhiteSpace(s)).ToList() : new(),
            RecommendedTopics    = root.TryGetProperty("recommendedTopics", out var rt)
                ? rt.EnumerateArray().Select(x => x.GetString() ?? "").Where(s => !string.IsNullOrWhiteSpace(s)).ToList() : new(),
            SummaryFeedback      = root.TryGetProperty("summaryFeedback", out var sf)       ? sf.GetString() ?? "" : "",
            EnglishLearningPlan  = learningPlan.Where(x => !string.IsNullOrWhiteSpace(x.Topic)).ToList()
        };
    }

    private static string NormalizeAudioMimeType(string? mimeType)
    {
        if (string.IsNullOrWhiteSpace(mimeType))
            return "audio/webm";

        var baseMime = mimeType.Split(';')[0].Trim().ToLowerInvariant();
        return baseMime switch
        {
            "audio/webm" or "video/webm" => "audio/webm",
            "audio/ogg" => "audio/ogg",
            "audio/mp4" or "audio/m4a" or "audio/aac" => "audio/mp4",
            "audio/mpeg" or "audio/mp3" => "audio/mp3",
            "audio/wav" or "audio/wave" or "audio/x-wav" => "audio/wav",
            _ => "audio/webm"
        };
    }

    private static string ParseTranscriptionResponse(string rawJson)
    {
        using var doc = JsonDocument.Parse(rawJson);
        var text = doc.RootElement
            .GetProperty("candidates")[0]
            .GetProperty("content")
            .GetProperty("parts")[0]
            .GetProperty("text")
            .GetString() ?? "{}";

        try
        {
            using var inner = JsonDocument.Parse(text);
            if (inner.RootElement.TryGetProperty("transcript", out var t))
            {
                return t.GetString()?.Trim() ?? string.Empty;
            }
        }
        catch (JsonException)
        {
            // If Gemini returned plain text instead of JSON, trim and return it cleanly
            return text.Trim();
        }

        return string.Empty;
    }
}
