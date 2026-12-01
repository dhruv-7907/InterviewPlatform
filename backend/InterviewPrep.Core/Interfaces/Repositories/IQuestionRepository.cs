using InterviewPrep.Core.Entities;
using InterviewPrep.Core.Models;

namespace InterviewPrep.Core.Interfaces.Repositories;

/// <summary>
/// Data access contract for question bank operations.
/// </summary>
public interface IQuestionRepository
{
    Task<IEnumerable<Question>> GetAllAsync(QuestionFilterModel filter);
    Task<Question?> GetByIdAsync(int questionId);
    Task<int> CreateAsync(Question question);
    Task<bool> UpdateAsync(Question question);
    Task<bool> DeleteAsync(int questionId);
    Task<bool> UpdateStatusAsync(int questionId, string status);
    Task<IEnumerable<Question>> GetUnaskedQuestionsAsync(int sessionId, string? category, string difficultyLevel);
    Task<Question?> GetNextQuestionForUserAsync(int userId, int currentSessionId, IEnumerable<string>? categories, string difficultyLevel, string questionType, IEnumerable<string>? practiceStatuses = null);
    Task<int> BulkInsertAsync(IEnumerable<Question> questions);
}
