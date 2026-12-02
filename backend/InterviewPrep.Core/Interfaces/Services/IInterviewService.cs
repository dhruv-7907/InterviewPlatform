using InterviewPrep.Core.Models;

namespace InterviewPrep.Core.Interfaces.Services;

/// <summary>
/// Business logic contract for interview session lifecycle.
/// </summary>
public interface IInterviewService
{
    Task<StartSessionResultModel> StartSessionAsync(int userId, StartInterviewModel model);
    Task<AIAnswerResponseModel> SubmitAnswerAsync(int sessionId, SubmitAnswerModel model);
    Task<EvaluationModel> EndSessionAsync(int sessionId);
    Task<SessionStatusModel> GetSessionStatusAsync(int sessionId);
    Task<IEnumerable<InterviewPrep.Core.Entities.InterviewSession>> GetHistoryAsync(int userId);
    Task<TranscribeAudioResultModel> TranscribeAudioAsync(
        byte[] audioBytes,
        string mimeType,
        string? questionText = null,
        string? category = null,
        string? roughTranscript = null);
}
