namespace InterviewPrep.Core.Entities;

/// <summary>
/// An interview question stored in the question bank.
/// </summary>
public class Question
{
    public int QuestionId { get; set; }
    public string QuestionText { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string DifficultyLevel { get; set; } = string.Empty;
    public string PracticeStatus { get; set; } = "NotPracticed";
    public string QuestionType { get; set; } = "Theory";
    public string? CodeSnippet { get; set; }
    public string? ExpectedOutput { get; set; }
    public string? IdealAnswer { get; set; }
    public string? Tags { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
