namespace InterviewPrep.Core.Entities;

/// <summary>
/// One interview session (Morning or Evening, 25 minutes).
/// </summary>
public class InterviewSession
{
    public int SessionId { get; set; }
    public int UserId { get; set; }
    public string SessionType { get; set; } = string.Empty;  // Morning | Evening
    public string? Category { get; set; }
    public string? PracticeStatuses { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public int? DurationMinutes { get; set; }
    public string Status { get; set; } = "InProgress";       // InProgress | Completed | Abandoned
    public DateTime CreatedAt { get; set; }
}
