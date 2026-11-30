namespace InterviewPrep.Core.Entities;

/// <summary>
/// Links a question to a session and stores the user answer + AI feedback for that question.
/// </summary>
public class SessionQuestion
{
    public int SessionQuestionId { get; set; }
    public int SessionId { get; set; }
    public int QuestionId { get; set; }
    public int QuestionOrder { get; set; }
    public bool IsFollowUp { get; set; }
    public string? FollowUpText { get; set; }
    public string? UserAnswer { get; set; }
    public string? AIFeedback { get; set; }
    public decimal? TechnicalScore { get; set; }
    public decimal? CommunicationScore { get; set; }
    public DateTime AskedAt { get; set; }
}
