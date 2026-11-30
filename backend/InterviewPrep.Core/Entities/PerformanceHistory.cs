namespace InterviewPrep.Core.Entities;

/// <summary>
/// Daily aggregate performance record used for dashboard charts and trend analysis.
/// </summary>
public class PerformanceHistory
{
    public int HistoryId { get; set; }
    public int UserId { get; set; }
    public DateOnly RecordDate { get; set; }
    public int SessionsCompleted { get; set; }
    public decimal? AvgTechnicalScore { get; set; }
    public decimal? AvgCommunicationScore { get; set; }
    public decimal? AvgOverallScore { get; set; }
    public int TotalQuestionsAnswered { get; set; }
}
