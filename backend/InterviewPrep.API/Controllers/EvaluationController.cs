using System.Security.Claims;
using InterviewPrep.Core.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InterviewPrep.API.Controllers;

/// <summary>
/// Returns AI evaluations for completed interview sessions.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EvaluationController : ControllerBase
{
    private readonly IEvaluationService _evalService;
    private readonly ILogger<EvaluationController> _logger;

    public EvaluationController(IEvaluationService evalService, ILogger<EvaluationController> logger)
    {
        _evalService = evalService;
        _logger = logger;
    }

    /// <summary>
    /// GET /api/evaluation/{sessionId} — full evaluation details for one session.
    /// </summary>
    [HttpGet("{sessionId:int}")]
    public async Task<IActionResult> GetBySession(int sessionId)
    {
        var evaluation = await _evalService.GetEvaluationAsync(sessionId);
        if (evaluation == null)
            return NotFound(new { success = false, message = $"No evaluation found for session {sessionId}." });

        return Ok(new { success = true, data = evaluation });
    }

    /// <summary>
    /// GET /api/evaluation/history — list of all evaluation summaries for the user.
    /// </summary>
    [HttpGet("history")]
    public async Task<IActionResult> GetHistory()
    {
        var userId = GetUserId();
        var history = await _evalService.GetHistoryAsync(userId);
        return Ok(new { success = true, data = history });
    }

    private int GetUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? throw new UnauthorizedAccessException("User ID claim not found.");
        return int.Parse(claim);
    }
}
