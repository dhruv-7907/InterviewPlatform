using System.Security.Claims;
using InterviewPrep.Core.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InterviewPrep.API.Controllers;

/// <summary>
/// Provides dashboard data: summary stats, weekly charts, topic progress.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IEvaluationService _evalService;
    private readonly ILogger<DashboardController> _logger;

    public DashboardController(IEvaluationService evalService, ILogger<DashboardController> logger)
    {
        _evalService = evalService;
        _logger = logger;
    }

    /// <summary>
    /// GET /api/dashboard/summary — total sessions, avg scores, strong/weak topics.
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var userId = GetUserId();
        var summary = await _evalService.GetDashboardSummaryAsync(userId);
        return Ok(new { success = true, data = summary });
    }

    /// <summary>
    /// GET /api/dashboard/weekly — last 7 days of daily performance for chart display.
    /// </summary>
    [HttpGet("weekly")]
    public async Task<IActionResult> GetWeekly()
    {
        var userId = GetUserId();
        var weekly = await _evalService.GetWeeklyProgressAsync(userId);
        return Ok(new { success = true, data = weekly });
    }

    /// <summary>
    /// GET /api/dashboard/progress — per-topic trend (improving/declining/stable).
    /// </summary>
    [HttpGet("progress")]
    public async Task<IActionResult> GetProgress()
    {
        var userId = GetUserId();
        var progress = await _evalService.GetTopicProgressAsync(userId);
        return Ok(new { success = true, data = progress });
    }

    private int GetUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? throw new UnauthorizedAccessException("User ID claim not found.");
        return int.Parse(claim);
    }
}
