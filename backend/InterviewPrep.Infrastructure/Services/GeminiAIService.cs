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
/// Sends structured prompts and parses JSON responses.
/// Full implementation: Phase 5.
/// </summary>
public class GeminiAIService : IAIService
{
    private readonly HttpClient _httpClient;
    private readonly string _apiKey;
    private readonly ILogger<GeminiAIService> _logger;

    // System prompt that defines the interviewer persona
    private const string SystemPrompt = @"
You are a professional technical interviewer for a Full Stack Developer role (.NET + React).
Rules:
- Ask ONE question at a time
- Wait for user answer before next question
- Ask follow-up if answer is incomplete or incorrect
- Do NOT give hints before the user answers
- Be professional and friendly
- Gradually increase difficulty based on performance
- Evaluate technical accuracy and English separately
- If an Ideal/Expected Answer from candidate notes/PDF is provided, evaluate technical correctness directly against that Ideal Answer.
- Always provide thorough English feedback:
  - 'grammarMistakes': Array of exact grammatical mistakes made in the spoken answer (e.g. 'Used past tense instead of present: I make -> I made', 'Missing preposition: listen music -> listen to music', 'Subject-verb agreement: he do -> he does'). If no mistakes, provide an empty array.
  - 'correctedEnglish': A fluent, polished, professional English version of how to express their answer cleanly in an interview.
  - 'englishSuggestion': A concise coaching tip explaining the grammar mistake and how to speak better English.
- Return ONLY valid JSON — no extra text

Response JSON format:
{
  ""nextQuestion"": ""string"",
  ""isFollowUp"": boolean,
  ""technicalScore"": number,
  ""communicationScore"": number,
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
            ? $"\nExpected / Ideal Answer from reference notes/PDF:\n\"\"\"{idealAnswer.Trim()}\"\"\"\nCompare the user's answer directly against this Ideal Answer for technical score & feedback.\n"
            : "";

        var userMessage = $@"
Category: {category}
Question #{questionNumber}: {questionText}
User's Spoken Answer: {userAnswer}
{idealAnswerPrompt}
Average score so far: {avgScoreSoFar}/10

Evaluate the answer against the question and ideal answer (if provided), analyze grammar mistakes, suggest corrected English and coaching tips, and return JSON only.";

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

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={_apiKey}";
        var json = JsonSerializer.Serialize(requestBody);
        var content = new StringContent(json, Encoding.UTF8, "application/json");

        _logger.LogInformation("Sending answer to Gemini for evaluation. Question #{Number}", questionNumber);

        var response = await _httpClient.PostAsync(url, content);
        response.EnsureSuccessStatusCode();

        var responseJson = await response.Content.ReadAsStringAsync();
        return ParseGeminiResponse(responseJson);
    }

    /// <inheritdoc />
    public async Task<EvaluationModel> GenerateSessionEvaluationAsync(
        List<(string Question, string Answer, decimal TechnicalScore, decimal CommunicationScore)> qaPairs,
        string category)
    {
        var qaText = string.Join("\n\n", qaPairs.Select((qa, i) =>
            $"Q{i + 1}: {qa.Question}\nA: {qa.Answer}\nScores: Technical={qa.TechnicalScore}, Communication={qa.CommunicationScore}"));

        var prompt = $@"
Based on this interview session ({category}), provide a comprehensive evaluation.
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
  ""summaryFeedback"": ""string""
}}

Session Q&A:
{qaText}";

        var requestBody = new
        {
            contents = new[] { new { role = "user", parts = new[] { new { text = prompt } } } },
            generationConfig = new { temperature = 0.2, responseMimeType = "application/json" }
        };

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={_apiKey}";
        var json = JsonSerializer.Serialize(requestBody);
        var content = new StringContent(json, Encoding.UTF8, "application/json");

        _logger.LogInformation("Requesting session evaluation from Gemini.");
        var response = await _httpClient.PostAsync(url, content);
        response.EnsureSuccessStatusCode();

        var responseJson = await response.Content.ReadAsStringAsync();
        return ParseSessionEvaluation(responseJson);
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

        return JsonSerializer.Deserialize<AIAnswerResponseModel>(text,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
            ?? new AIAnswerResponseModel();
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

        return new EvaluationModel
        {
            TechnicalScore       = root.TryGetProperty("technicalScore", out var ts)       ? (decimal?)ts.GetDecimal()       : null,
            GrammarScore         = root.TryGetProperty("grammarScore", out var gs)         ? (decimal?)gs.GetDecimal()       : null,
            CommunicationScore   = root.TryGetProperty("communicationScore", out var cs)   ? (decimal?)cs.GetDecimal()       : null,
            AnswerStructureScore = root.TryGetProperty("answerStructureScore", out var ass) ? (decimal?)ass.GetDecimal()     : null,
            PracticalScore       = root.TryGetProperty("practicalScore", out var ps)       ? (decimal?)ps.GetDecimal()       : null,
            OverallScore         = root.TryGetProperty("overallScore", out var os)         ? (decimal?)os.GetDecimal()       : null,
            WeakTopics           = root.TryGetProperty("weakTopics", out var wt)
                ? wt.EnumerateArray().Select(x => x.GetString() ?? "").ToList() : new(),
            StrongTopics         = root.TryGetProperty("strongTopics", out var st)
                ? st.EnumerateArray().Select(x => x.GetString() ?? "").ToList() : new(),
            RecommendedTopics    = root.TryGetProperty("recommendedTopics", out var rt)
                ? rt.EnumerateArray().Select(x => x.GetString() ?? "").ToList() : new(),
            SummaryFeedback      = root.TryGetProperty("summaryFeedback", out var sf)      ? sf.GetString() ?? "" : ""
        };
    }
}
