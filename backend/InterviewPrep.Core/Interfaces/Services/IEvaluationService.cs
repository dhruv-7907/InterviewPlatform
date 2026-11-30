using InterviewPrep.Core.Models;

namespace InterviewPrep.Core.Interfaces.Services;

/// <summary>
/// Business logic contract for retrieving evaluations and dashboard data.
/// </summary>
public interface IEvaluationService
{
    Task<EvaluationModel?> GetEvaluationAsync(int sessionId);
    Task<IEnumerable<EvaluationSummaryModel>> GetHistoryAsync(int userId);
    Task<DashboardSummaryModel> GetDashboardSummaryAsync(int userId);
    Task<IEnumerable<WeeklyProgressModel>> GetWeeklyProgressAsync(int userId);
    Task<IEnumerable<TopicProgressModel>> GetTopicProgressAsync(int userId);
}
