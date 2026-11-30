using InterviewPrep.Core.Entities;

namespace InterviewPrep.Core.Interfaces.Repositories;

/// <summary>
/// Data access contract for interview session operations.
/// </summary>
public interface IInterviewRepository
{
    Task<int> CreateSessionAsync(InterviewSession session);
    Task<InterviewSession?> GetSessionByIdAsync(int sessionId);
    Task<bool> UpdateSessionAsync(InterviewSession session);
    Task<IEnumerable<InterviewSession>> GetSessionHistoryAsync(int userId);

    Task<int> AddSessionQuestionAsync(SessionQuestion sessionQuestion);
    Task<SessionQuestion?> GetSessionQuestionByIdAsync(int sessionQuestionId);
    Task<bool> UpdateSessionQuestionAsync(SessionQuestion sessionQuestion);
    Task<IEnumerable<SessionQuestion>> GetSessionQuestionsAsync(int sessionId);
}
