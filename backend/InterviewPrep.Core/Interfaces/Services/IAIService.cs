using InterviewPrep.Core.Models;

namespace InterviewPrep.Core.Interfaces.Services;

/// <summary>
/// Contract for Gemini AI interactions.
/// </summary>
public interface IAIService
{
    /// <summary>
    /// Evaluates a user's answer to a question and returns structured AI feedback.
    /// Can compare directly against an IdealAnswer if provided.
    /// </summary>
    Task<AIAnswerResponseModel> EvaluateAnswerAsync(
        string questionText,
        string userAnswer,
        string category,
        int questionNumber,
        decimal avgScoreSoFar,
        string? idealAnswer = null);

    /// <summary>
    /// Generates a final session evaluation summary from all Q&amp;A pairs.
    /// </summary>
    Task<EvaluationModel> GenerateSessionEvaluationAsync(
        List<(string Question, string Answer, decimal TechnicalScore, decimal CommunicationScore)> qaPairs,
        string category);
}
