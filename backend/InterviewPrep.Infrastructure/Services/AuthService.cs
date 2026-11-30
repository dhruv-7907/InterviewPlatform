using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using BCrypt.Net;
using InterviewPrep.Core.Entities;
using InterviewPrep.Core.Interfaces.Repositories;
using InterviewPrep.Core.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace InterviewPrep.Infrastructure.Services;

/// <summary>
/// Handles user registration, login, and JWT token generation.
/// Passwords are stored as BCrypt hashes — never plain text.
/// JWT signing key is read from appsettings.json only.
/// </summary>
public class AuthService
{
    private readonly IUserRepository _userRepo;
    private readonly IConfiguration _config;

    public AuthService(IUserRepository userRepo, IConfiguration config)
    {
        _userRepo = userRepo;
        _config = config;
    }

    /// <summary>
    /// Registers a new user. Returns error message if username already exists.
    /// </summary>
    public async Task<(bool Success, string? Error, AuthResponseModel? Response)> RegisterAsync(RegisterModel model)
    {
        // Check for duplicate username
        var existing = await _userRepo.GetByUsernameAsync(model.Username);
        if (existing != null)
            return (false, "Username already exists. Choose a different username.", null);

        // Hash password with BCrypt (work factor 12 for security)
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(model.Password, workFactor: 12);

        var user = new User
        {
            Username = model.Username,
            PasswordHash = passwordHash
        };

        var userId = await _userRepo.CreateAsync(user);
        user.UserId = userId;

        var response = GenerateToken(user);
        return (true, null, response);
    }

    /// <summary>
    /// Authenticates a user and returns a JWT token on success.
    /// </summary>
    public async Task<(bool Success, string? Error, AuthResponseModel? Response)> LoginAsync(LoginModel model)
    {
        var user = await _userRepo.GetByUsernameAsync(model.Username);

        // Use BCrypt.Verify to prevent timing attacks
        if (user == null || !BCrypt.Net.BCrypt.Verify(model.Password, user.PasswordHash))
            return (false, "Invalid username or password.", null);

        var response = GenerateToken(user);
        return (true, null, response);
    }

    // ─── Private Helpers ────────────────────────────────────────────

    /// <summary>
    /// Generates a signed JWT token with user claims.
    /// Token expiry is configured via Jwt:ExpiryHours in appsettings.json.
    /// </summary>
    private AuthResponseModel GenerateToken(User user)
    {
        var jwtSettings = _config.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["Key"]!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var expiryHours = int.TryParse(jwtSettings["ExpiryHours"], out var h) ? h : 24;
        var expiresAt = DateTime.UtcNow.AddHours(expiryHours);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: jwtSettings["Issuer"],
            audience: jwtSettings["Audience"],
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials
        );

        return new AuthResponseModel
        {
            Token = new JwtSecurityTokenHandler().WriteToken(token),
            Username = user.Username,
            ExpiresAt = expiresAt
        };
    }
}
