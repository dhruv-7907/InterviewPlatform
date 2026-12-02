using System.Security.Claims;
using InterviewPrep.API.Hubs;
using InterviewPrep.Core.Interfaces.Services;
using InterviewPrep.Core.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace InterviewPrep.API.Controllers;

/// <summary>
/// Manages interview session lifecycle and real-time SignalR broadcasts.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class InterviewController : ControllerBase
{
    private readonly IInterviewService _interviewService;
    private readonly IHubContext<InterviewHub> _hubContext;
    private readonly ILogger<InterviewController> _logger;

    public InterviewController(
        IInterviewService interviewService,
        IHubContext<InterviewHub> hubContext,
        ILogger<InterviewController> logger)
    {
        _interviewService = interviewService;
        _hubContext = hubContext;
        _logger = logger;
    }

    /// <summary>
    /// POST /api/interview/start — starts a new session, picks deduplicated warmup question, broadcasts to SignalR.
    /// </summary>
    [HttpPost("start")]
    public async Task<IActionResult> Start([FromBody] StartInterviewModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var userId = GetUserId();
        var result = await _interviewService.StartSessionAsync(userId, model);

        // Broadcast to SignalR group
        await _hubContext.Clients.Group($"session-{result.SessionId}")
            .SendAsync("QuestionAsked", new
            {
                sessionQuestionId = result.SessionQuestionId,
                questionText = result.FirstQuestion,
                category = result.Category,
                difficultyLevel = result.DifficultyLevel,
                questionType = result.QuestionType,
                codeSnippet = result.CodeSnippet,
                order = 1,
                isFollowUp = false
            });

        return Ok(new
        {
            success = true,
            data = result
        });
    }

    /// <summary>
    /// POST /api/interview/{sessionId}/answer — submits answer, evaluates tech + grammar, broadcasts next question.
    /// </summary>
    [HttpPost("{sessionId:int}/answer")]
    public async Task<IActionResult> SubmitAnswer(int sessionId, [FromBody] SubmitAnswerModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var result = await _interviewService.SubmitAnswerAsync(sessionId, model);

        // Broadcast live evaluation and next question
        await _hubContext.Clients.Group($"session-{sessionId}")
            .SendAsync("AnswerEvaluated", new
            {
                technicalScore = result.TechnicalScore,
                communicationScore = result.CommunicationScore,
                correctedEnglish = result.CorrectedEnglish,
                feedback = result.TechnicalFeedback,
                grammarMistakes = result.GrammarMistakes,
                englishSuggestion = result.EnglishSuggestion
            });

        if (!result.SessionComplete && !string.IsNullOrEmpty(result.NextQuestion))
        {
            await _hubContext.Clients.Group($"session-{sessionId}")
                .SendAsync("QuestionAsked", new
                {
                    sessionQuestionId = result.NextSessionQuestionId,
                    questionText = result.NextQuestion,
                    category = result.Category,
                    difficultyLevel = result.DifficultyLevel,
                    questionType = result.QuestionType,
                    codeSnippet = result.CodeSnippet,
                    order = result.QuestionOrder,
                    isFollowUp = result.IsFollowUp
                });
        }

        return Ok(new { success = true, data = result });
    }

    /// <summary>
    /// POST /api/interview/{sessionId}/end — ends the session and triggers AI evaluation.
    /// </summary>
    [HttpPost("{sessionId:int}/end")]
    public async Task<IActionResult> EndSession(int sessionId)
    {
        var evaluation = await _interviewService.EndSessionAsync(sessionId);

        await _hubContext.Clients.Group($"session-{sessionId}")
            .SendAsync("SessionEnded", evaluation);

        return Ok(new { success = true, data = evaluation });
    }

    /// <summary>
    /// GET /api/interview/{sessionId}/status — returns current session status and elapsed time.
    /// </summary>
    [HttpGet("{sessionId:int}/status")]
    public async Task<IActionResult> GetStatus(int sessionId)
    {
        var status = await _interviewService.GetSessionStatusAsync(sessionId);
        return Ok(new { success = true, data = status });
    }

    /// <summary>
    /// GET /api/interview/history — all past sessions for the current user.
    /// </summary>
    [HttpGet("history")]
    public async Task<IActionResult> GetHistory()
    {
        var userId = GetUserId();
        var history = await _interviewService.GetHistoryAsync(userId);
        return Ok(new { success = true, data = history });
    }

    /// <summary>
    /// POST /api/interview/transcribe — transcribes recorded candidate audio using technical interview context.
    /// </summary>
    [HttpPost("transcribe")]
    [RequestSizeLimit(15 * 1024 * 1024)]
    public async Task<IActionResult> TranscribeAudio(
        [FromForm] IFormFile? audio,
        [FromForm] string? questionText,
        [FromForm] string? category,
        [FromForm] string? roughTranscript)
    {
        if (audio == null || audio.Length == 0)
        {
            return Ok(new
            {
                success = true,
                data = new TranscribeAudioResultModel
                {
                    Transcript = roughTranscript ?? string.Empty,
                    UsedAi = false
                }
            });
        }

        if (audio.Length > 15 * 1024 * 1024)
        {
            return BadRequest(new { success = false, message = "Audio recording exceeds 15 MB limit." });
        }

        using var ms = new MemoryStream();
        await audio.CopyToAsync(ms);
        var result = await _interviewService.TranscribeAudioAsync(
            ms.ToArray(),
            audio.ContentType,
            questionText,
            category,
            roughTranscript);

        return Ok(new { success = true, data = result });
    }

    // ─── Helpers ────────────────────────────────────────────────────

    private int GetUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? throw new UnauthorizedAccessException("User ID claim not found in token.");
        return int.Parse(claim);
    }
}
