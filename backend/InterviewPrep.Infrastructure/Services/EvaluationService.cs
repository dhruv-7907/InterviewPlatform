using System.Text.Json;
using InterviewPrep.Core.Interfaces.Repositories;
using InterviewPrep.Core.Interfaces.Services;
using InterviewPrep.Core.Models;

namespace InterviewPrep.Infrastructure.Services;

/// <summary>
/// Provides evaluation retrieval and dashboard aggregation.
/// Full implementation: Phase 6. This stub compiles cleanly for Phase 1.
/// </summary>
public class EvaluationService : IEvaluationService
{
    private readonly IEvaluationRepository _evalRepo;
    private readonly IInterviewRepository _interviewRepo;

    public EvaluationService(IEvaluationRepository evalRepo, IInterviewRepository interviewRepo)
    {
        _evalRepo = evalRepo;
        _interviewRepo = interviewRepo;
    }

    /// <inheritdoc />
    public async Task<EvaluationModel?> GetEvaluationAsync(int sessionId)
    {
        var eval = await _evalRepo.GetEvaluationBySessionIdAsync(sessionId);
        if (eval == null) return null;

        var session = await _interviewRepo.GetSessionByIdAsync(sessionId);
        var questionReviews = await _evalRepo.GetSessionQuestionReviewsAsync(sessionId);

        return new EvaluationModel
        {
            EvaluationId         = eval.EvaluationId,
            SessionId            = eval.SessionId,
            SessionType          = session?.SessionType ?? "Morning",
            DurationMinutes      = session?.DurationMinutes ?? 25,
            TechnicalScore       = eval.TechnicalScore,
            GrammarScore         = eval.GrammarScore,
            CommunicationScore   = eval.CommunicationScore,
            AnswerStructureScore = eval.AnswerStructureScore,
            PracticalScore       = eval.PracticalScore,
            OverallScore         = eval.OverallScore,
            WeakTopics           = eval.WeakTopics?.Split(',', StringSplitOptions.RemoveEmptyEntries).Select(s => s.Trim()).ToList() ?? new(),
            StrongTopics         = eval.StrongTopics?.Split(',', StringSplitOptions.RemoveEmptyEntries).Select(s => s.Trim()).ToList() ?? new(),
            RecommendedTopics    = eval.RecommendedTopics?.Split(',', StringSplitOptions.RemoveEmptyEntries).Select(s => s.Trim()).ToList() ?? new(),
            SummaryFeedback      = eval.SummaryFeedback ?? string.Empty,
            EnglishLearningPlan  = DeserializeLearningPlan(eval.EnglishLearningPlan),
            CreatedAt            = eval.CreatedAt,
            Questions            = questionReviews.ToList()
        };
    }

    private static List<EnglishLearningTopicModel> DeserializeLearningPlan(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return new();
        try
        {
            return JsonSerializer.Deserialize<List<EnglishLearningTopicModel>>(
                json,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new();
        }
        catch
        {
            return new();
        }
    }

    /// <inheritdoc />
    public async Task<IEnumerable<EvaluationSummaryModel>> GetHistoryAsync(int userId)
        => await _evalRepo.GetEvaluationHistoryAsync(userId);

    /// <inheritdoc />
    public async Task<DashboardSummaryModel> GetDashboardSummaryAsync(int userId)
    {
        var history = (await _evalRepo.GetPerformanceHistoryAsync(userId, 30)).ToList();
        var allSessions = (await _interviewRepo.GetSessionHistoryAsync(userId)).ToList();

        var todaySessions = allSessions
            .Where(s => s.StartTime.Date == DateTime.UtcNow.Date && s.Status == "Completed")
            .ToList();

        bool morningDone = todaySessions.Any(s => s.SessionType.Equals("Morning", StringComparison.OrdinalIgnoreCase));
        bool eveningDone = todaySessions.Any(s => s.SessionType.Equals("Evening", StringComparison.OrdinalIgnoreCase));

        var avgOverall = history.Any(h => h.AvgOverallScore.HasValue)
            ? Math.Round(history.Where(h => h.AvgOverallScore.HasValue).Average(h => h.AvgOverallScore!.Value), 1)
            : (decimal?)null;

        var avgTech = history.Any(h => h.AvgTechnicalScore.HasValue)
            ? Math.Round(history.Where(h => h.AvgTechnicalScore.HasValue).Average(h => h.AvgTechnicalScore!.Value), 1)
            : (decimal?)null;

        var avgComm = history.Any(h => h.AvgCommunicationScore.HasValue)
            ? Math.Round(history.Where(h => h.AvgCommunicationScore.HasValue).Average(h => h.AvgCommunicationScore!.Value), 1)
            : (decimal?)null;

        int readinessPct = avgOverall.HasValue
            ? (int)Math.Clamp(Math.Round(avgOverall.Value * 10m), 10, 100)
            : 60;

        string readinessMsg = readinessPct >= 80
            ? "High Readiness — Strong Candidate for 5–6 LPA+ Technical Rounds"
            : readinessPct >= 65
            ? "Competitive Pace — Focus on English Grammar & STAR Structure"
            : "Foundation Phase — Complete 2 Daily Sessions to Accelerate";

        // Collect topics
        var topicList = (await _evalRepo.GetTopicProgressAsync(userId)).ToList();
        var strong = topicList.Where(t => t.AverageScore >= 7.5m).Select(t => t.Topic).Take(5).ToList();
        var weak = topicList.Where(t => t.AverageScore < 7.0m).Select(t => t.Topic).Take(5).ToList();

        return new DashboardSummaryModel
        {
            TotalSessions           = allSessions.Count(s => s.Status == "Completed"),
            TodaySessions           = todaySessions.Count,
            MorningCompletedToday   = morningDone,
            EveningCompletedToday   = eveningDone,
            AvgOverallScore         = avgOverall,
            AvgTechnicalScore       = avgTech,
            AvgCommunicationScore   = avgComm,
            TotalQuestionsAnswered  = history.Sum(h => h.TotalQuestionsAnswered),
            ReadinessPercentage     = readinessPct,
            ReadinessMessage        = readinessMsg,
            StrongTopics            = strong.Any() ? strong : new List<string> { "C# Fundamentals", "REST Web API" },
            WeakTopics              = weak.Any() ? weak : new List<string> { "Complex SQL Joins", "React Performance" }
        };
    }

    /// <inheritdoc />
    public async Task<IEnumerable<WeeklyProgressModel>> GetWeeklyProgressAsync(int userId)
    {
        var history = (await _evalRepo.GetPerformanceHistoryAsync(userId, 7))
            .OrderBy(h => h.RecordDate)
            .ToList();

        // If history has fewer than 7 days, generate a complete 7-day chronological window
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var result = new List<WeeklyProgressModel>();

        for (int i = 6; i >= 0; i--)
        {
            var date = today.AddDays(-i);
            var existing = history.FirstOrDefault(h => h.RecordDate == date);

            result.Add(new WeeklyProgressModel
            {
                RecordDate            = date,
                AvgOverallScore       = existing?.AvgOverallScore,
                AvgTechnicalScore     = existing?.AvgTechnicalScore,
                AvgCommunicationScore = existing?.AvgCommunicationScore,
                SessionsCompleted     = existing?.SessionsCompleted ?? 0,
                TotalQuestionsAnswered = existing?.TotalQuestionsAnswered ?? 0
            });
        }

        return result;
    }

    /// <inheritdoc />
    public async Task<IEnumerable<TopicProgressModel>> GetTopicProgressAsync(int userId)
    {
        var list = (await _evalRepo.GetTopicProgressAsync(userId)).ToList();

        // Ensure key tech categories always appear in the matrix
        var defaultTopics = new[] { "CSharp", "ASPNETCore", "WebAPI", "SQLServer", "ReactJS", "JavaScript", "OOPs" };
        foreach (var def in defaultTopics)
        {
            if (!list.Any(t => t.Topic.Equals(def, StringComparison.OrdinalIgnoreCase)))
            {
                list.Add(new TopicProgressModel
                {
                    Topic = def,
                    TotalQuestions = 0,
                    AverageScore = null,
                    LatestScore = null,
                    Trend = "Ready to Practice",
                    MasteryLevel = "Not Started"
                });
            }
        }

        return list;
    }
}
