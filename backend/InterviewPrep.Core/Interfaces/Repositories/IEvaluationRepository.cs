using InterviewPrep.Core.Entities;
using InterviewPrep.Core.Models;

namespace InterviewPrep.Core.Interfaces.Repositories;

/// <summary>
/// Data access contract for evaluation and performance history.
/// </summary>
public interface IEvaluationRepository
{
    Task<int> CreateEvaluationAsync(Evaluation evaluation);
    Task<Evaluation?> GetEvaluationBySessionIdAsync(int sessionId);
    Task<IEnumerable<EvaluationSummaryModel>> GetEvaluationHistoryAsync(int userId);
    Task<IEnumerable<QuestionReviewModel>> GetSessionQuestionReviewsAsync(int sessionId);

    Task UpsertPerformanceHistoryAsync(PerformanceHistory history);
    Task<IEnumerable<PerformanceHistory>> GetPerformanceHistoryAsync(int userId, int days = 7);
    Task<IEnumerable<TopicProgressModel>> GetTopicProgressAsync(int userId);
}
