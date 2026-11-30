namespace InterviewPrep.Core.Models;

/// <summary>
/// Overall summary shown on the main dashboard.
/// </summary>
public class DashboardSummaryModel
{
    public int TotalSessions { get; set; }
    public int TodaySessions { get; set; }
    public bool MorningCompletedToday { get; set; }
    public bool EveningCompletedToday { get; set; }
    public decimal? AvgOverallScore { get; set; }
    public decimal? AvgTechnicalScore { get; set; }
    public decimal? AvgCommunicationScore { get; set; }
    public int TotalQuestionsAnswered { get; set; }
    public int ReadinessPercentage { get; set; }
    public string ReadinessMessage { get; set; } = string.Empty;
    public List<string> WeakTopics { get; set; } = new();
    public List<string> StrongTopics { get; set; } = new();
}

/// <summary>
/// Weekly score data for chart rendering on the dashboard.
/// </summary>
public class WeeklyProgressModel
{
    public DateOnly RecordDate { get; set; }
    public decimal? AvgOverallScore { get; set; }
    public decimal? AvgTechnicalScore { get; set; }
    public decimal? AvgCommunicationScore { get; set; }
    public int SessionsCompleted { get; set; }
    public int TotalQuestionsAnswered { get; set; }
}

/// <summary>
/// Progress trend for a single category or topic over time.
/// </summary>
public class TopicProgressModel
{
    public string Topic { get; set; } = string.Empty;
    public int TotalQuestions { get; set; }
    public decimal? AverageScore { get; set; }
    public decimal? LatestScore { get; set; }
    public decimal? PreviousScore { get; set; }
    public string Trend { get; set; } = "Improving"; // Improving | Stable | NeedsPractice
    public string MasteryLevel { get; set; } = "Proficient"; // Mastered | Proficient | NeedsPractice
}
