namespace InterviewPrep.Core.Entities;

/// <summary>
/// Represents the single application user (personal tool).
/// </summary>
public class User
{
    public int UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
