using InterviewPrep.Core.Models;
using InterviewPrep.Infrastructure.Services;
using Microsoft.AspNetCore.Mvc;

namespace InterviewPrep.API.Controllers;

/// <summary>
/// Handles user registration and login.
/// JWT token is returned on success — stored by the React client.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AuthService _authService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(AuthService authService, ILogger<AuthController> logger)
    {
        _authService = authService;
        _logger = logger;
    }

    /// <summary>
    /// POST /api/auth/register — creates a new user account and returns a JWT.
    /// </summary>
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var (success, error, response) = await _authService.RegisterAsync(model);

        if (!success)
        {
            _logger.LogWarning("Registration failed for username {Username}: {Error}", model.Username, error);
            return BadRequest(new { success = false, message = error });
        }

        _logger.LogInformation("New user registered: {Username}", model.Username);
        return Ok(new { success = true, data = response });
    }

    /// <summary>
    /// POST /api/auth/login — authenticates and returns a JWT token.
    /// </summary>
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var (success, error, response) = await _authService.LoginAsync(model);

        if (!success)
        {
            _logger.LogWarning("Failed login attempt for username: {Username}", model.Username);
            return Unauthorized(new { success = false, message = error });
        }

        _logger.LogInformation("User logged in: {Username}", model.Username);
        return Ok(new { success = true, data = response });
    }
}
