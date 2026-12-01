namespace InterviewPrep.Core.Entities;

/// <summary>
/// End-of-session AI-generated evaluation with detailed score breakdown.
/// </summary>
public class Evaluation
{
    public int EvaluationId { get; set; }
    public int SessionId { get; set; }
    public decimal? TechnicalScore { get; set; }
    public decimal? GrammarScore { get; set; }
    public decimal? CommunicationScore { get; set; }
    public decimal? AnswerStructureScore { get; set; }
    public decimal? PracticalScore { get; set; }
    public decimal? OverallScore { get; set; }
    public string? WeakTopics { get; set; }
    public string? StrongTopics { get; set; }
    public string? RecommendedTopics { get; set; }
    public string? SummaryFeedback { get; set; }
    public string? EnglishLearningPlan { get; set; }
    public DateTime CreatedAt { get; set; }
}
