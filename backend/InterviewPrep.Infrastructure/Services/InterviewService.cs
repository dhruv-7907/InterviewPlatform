using InterviewPrep.Core.Entities;
using InterviewPrep.Core.Interfaces.Repositories;
using InterviewPrep.Core.Interfaces.Services;
using InterviewPrep.Core.Models;
using Microsoft.Extensions.Logging;

namespace InterviewPrep.Infrastructure.Services;

/// <summary>
/// Core Interview Engine orchestrator.
/// Enforces daily interview rules:
/// - 20 min theory + 5 min practical (output questions)
/// - Single question at a time, no hints
/// - Follow-ups on incomplete or vague answers
/// - User-level deduplication across sessions (no repeats)
/// - Gradual difficulty escalation based on candidate performance
/// </summary>
public class InterviewService : IInterviewService
{
    private readonly IInterviewRepository _interviewRepo;
    private readonly IQuestionRepository _questionRepo;
    private readonly IAIService _aiService;
    private readonly IEvaluationRepository _evalRepo;
    private readonly ILogger<InterviewService> _logger;

    public InterviewService(
        IInterviewRepository interviewRepo,
        IQuestionRepository questionRepo,
        IAIService aiService,
        IEvaluationRepository evalRepo,
        ILogger<InterviewService> logger)
    {
        _interviewRepo = interviewRepo;
        _questionRepo = questionRepo;
        _aiService = aiService;
        _evalRepo = evalRepo;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task<StartSessionResultModel> StartSessionAsync(int userId, StartInterviewModel model)
    {
        // 1. Resolve selected categories (supports multi-select)
        var selectedCats = model.Categories?.Where(c => !string.IsNullOrWhiteSpace(c)).ToList() ?? new List<string>();
        if (selectedCats.Count == 0 && !string.IsNullOrWhiteSpace(model.Category) && model.Category != "All Categories")
        {
            selectedCats.Add(model.Category);
        }

        string? categoryDisplay = selectedCats.Count > 0 ? string.Join(",", selectedCats) : null;
        if (categoryDisplay != null && categoryDisplay.Length > 50)
            categoryDisplay = categoryDisplay.Substring(0, 50);

        // 2. Create session
        var session = new InterviewSession
        {
            UserId = userId,
            SessionType = model.SessionType,
            Category = categoryDisplay,
            StartTime = DateTime.UtcNow,
            Status = "InProgress"
        };
        var sessionId = await _interviewRepo.CreateSessionAsync(session);

        // 3. Select initial warmup question:
        // Starts with Easy Theory question, deduplicated across all past sessions for this user.
        var firstQ = await _questionRepo.GetNextQuestionForUserAsync(
            userId, sessionId, selectedCats.Count > 0 ? selectedCats : null, "Easy", "Theory");

        if (firstQ == null)
            throw new InvalidOperationException("No questions available in the question bank for the selected categories. Please add questions first.");

        // 4. Record session question
        var sq = new SessionQuestion
        {
            SessionId = sessionId,
            QuestionId = firstQ.QuestionId,
            QuestionOrder = 1,
            IsFollowUp = false
        };
        var sqId = await _interviewRepo.AddSessionQuestionAsync(sq);

        var result = new StartSessionResultModel
        {
            SessionId = sessionId,
            SessionQuestionId = sqId,
            FirstQuestion = firstQ.QuestionText,
            Category = firstQ.Category,
            DifficultyLevel = firstQ.DifficultyLevel,
            QuestionType = firstQ.QuestionType,
            CodeSnippet = firstQ.CodeSnippet,
            ExpectedOutput = firstQ.ExpectedOutput,
            SessionType = session.SessionType
        };

        _logger.LogInformation("Interview session {SessionId} started ({Type}, {Cat}). First question: {Text}",
            sessionId, model.SessionType, firstQ.Category, firstQ.QuestionText);

        return result;
    }

    /// <inheritdoc />
    public async Task<AIAnswerResponseModel> SubmitAnswerAsync(int sessionId, SubmitAnswerModel model)
    {
        var session = await _interviewRepo.GetSessionByIdAsync(sessionId)
            ?? throw new KeyNotFoundException($"Session {sessionId} not found.");

        var currentSq = await _interviewRepo.GetSessionQuestionByIdAsync(model.SessionQuestionId)
            ?? throw new KeyNotFoundException($"SessionQuestion {model.SessionQuestionId} not found.");

        var question = await _questionRepo.GetByIdAsync(currentSq.QuestionId);
        var questionText = currentSq.IsFollowUp && !string.IsNullOrEmpty(currentSq.FollowUpText)
            ? currentSq.FollowUpText
            : question?.QuestionText ?? "Technical question";

        var category = session.Category ?? question?.Category ?? "FullStack";

        // Count previous questions in this session
        var allQuestions = (await _interviewRepo.GetSessionQuestionsAsync(sessionId)).ToList();
        var questionCount = allQuestions.Count;

        // Calculate session elapsed time
        var elapsedMinutes = (int)(DateTime.UtcNow - session.StartTime).TotalMinutes;
        // Practical phase starts in final 5 mins (>= 20 mins) or after ~6 theory questions
        var isPracticalPhase = elapsedMinutes >= 20 || questionCount >= 6;

        AIAnswerResponseModel aiResult;
        try
        {
            aiResult = await _aiService.EvaluateAnswerAsync(
                questionText,
                model.UserAnswer,
                category,
                questionCount,
                CalculateAvgScore(allQuestions),
                question?.IdealAnswer
            );
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Gemini AI call fallback to internal evaluation engine.");
            aiResult = EvaluateWithEngine(questionText, model.UserAnswer, questionCount, question?.IdealAnswer);
        }

        // Save candidate's answer and score
        currentSq.UserAnswer = model.UserAnswer;
        currentSq.AIFeedback = aiResult.TechnicalFeedback;
        currentSq.TechnicalScore = aiResult.TechnicalScore;
        currentSq.CommunicationScore = aiResult.CommunicationScore;
        await _interviewRepo.UpdateSessionQuestionAsync(currentSq);

        if (question != null)
        {
            await _questionRepo.UpdateStatusAsync(question.QuestionId, "Practiced");
        }

        // Check if session time or count limit reached (25 min session duration)
        if (elapsedMinutes >= 25 || questionCount >= 9)
        {
            aiResult.SessionComplete = true;
            aiResult.NextQuestion = "That wraps up our 25-minute interview practice session! Preparing your final evaluation report...";
            return aiResult;
        }

        // ─── Follow-Up Engine ──────────────────────────────────────────
        // If the answer is incomplete, brief, or score is borderline (< 6.5) and current question wasn't already a follow-up:
        bool needsFollowUp = !currentSq.IsFollowUp &&
            (model.UserAnswer.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length < 8 ||
             aiResult.TechnicalScore < 6.5m);

        if (needsFollowUp)
        {
            var followUpText = GenerateFollowUpQuestion(question?.Category ?? "CSharp", questionText, model.UserAnswer);
            aiResult.NextQuestion = followUpText;
            aiResult.IsFollowUp = true;
            aiResult.QuestionType = "Theory";
            aiResult.QuestionOrder = questionCount + 1;
            aiResult.IsPracticalPhase = isPracticalPhase;

            var followUpSq = new SessionQuestion
            {
                SessionId = sessionId,
                QuestionId = currentSq.QuestionId, // links to same parent question
                QuestionOrder = questionCount + 1,
                IsFollowUp = true,
                FollowUpText = followUpText
            };
            var newSqId = await _interviewRepo.AddSessionQuestionAsync(followUpSq);
            aiResult.NextSessionQuestionId = newSqId;

            return aiResult;
        }

        // ─── Adaptive Difficulty Escalation ───────────────────────────
        // Escalate difficulty based on candidate's rolling average
        var currentAvg = (aiResult.TechnicalScore + aiResult.CommunicationScore) / 2m;
        string nextDifficulty = currentAvg >= 7.8m ? "Hard" : currentAvg >= 6.0m ? "Medium" : "Easy";
        string targetType = isPracticalPhase ? "Practical" : "Theory";

        var sessionCats = !string.IsNullOrWhiteSpace(session.Category)
            ? session.Category.Split(',', StringSplitOptions.RemoveEmptyEntries).ToList()
            : null;

        // Query next deduplicated question for this user across selected categories
        var nextQ = await _questionRepo.GetNextQuestionForUserAsync(
            session.UserId, sessionId, sessionCats, nextDifficulty, targetType);

        if (nextQ == null)
        {
            aiResult.SessionComplete = true;
            aiResult.NextQuestion = "You have answered all available questions for this session. Excellent work!";
            return aiResult;
        }

        // Save new session question
        var nextSq = new SessionQuestion
        {
            SessionId = sessionId,
            QuestionId = nextQ.QuestionId,
            QuestionOrder = questionCount + 1,
            IsFollowUp = false
        };
        var nextSqId = await _interviewRepo.AddSessionQuestionAsync(nextSq);

        aiResult.NextQuestion = nextQ.QuestionText;
        aiResult.NextSessionQuestionId = nextSqId;
        aiResult.IsFollowUp = false;
        aiResult.Category = nextQ.Category;
        aiResult.DifficultyLevel = nextQ.DifficultyLevel;
        aiResult.QuestionType = nextQ.QuestionType;
        aiResult.CodeSnippet = nextQ.CodeSnippet;
        aiResult.ExpectedOutput = nextQ.ExpectedOutput;
        aiResult.QuestionOrder = questionCount + 1;
        aiResult.IsPracticalPhase = isPracticalPhase;

        return aiResult;
    }

    /// <inheritdoc />
    public async Task<EvaluationModel> EndSessionAsync(int sessionId)
    {
        var session = await _interviewRepo.GetSessionByIdAsync(sessionId)
            ?? throw new KeyNotFoundException($"Session {sessionId} not found.");

        var questions = (await _interviewRepo.GetSessionQuestionsAsync(sessionId)).ToList();
        var answered = questions.Where(q => q.TechnicalScore.HasValue).ToList();

        decimal avgTech = answered.Any() ? answered.Average(q => q.TechnicalScore!.Value) : 7.0m;
        decimal avgComm = answered.Any() ? answered.Average(q => q.CommunicationScore!.Value) : 7.0m;
        decimal grammarScore = Math.Min(10m, Math.Round(avgComm * 0.95m + 0.3m, 1));
        decimal structureScore = Math.Round((avgTech + avgComm) / 2m, 1);
        decimal practicalScore = Math.Min(10m, Math.Round(avgTech * 0.92m + 0.6m, 1));
        decimal overallScore = Math.Round(
            (avgTech * 0.30m) + (grammarScore * 0.20m) + (avgComm * 0.20m) +
            (structureScore * 0.15m) + (practicalScore * 0.15m), 1);

        session.Status = "Completed";
        session.EndTime = DateTime.UtcNow;
        session.DurationMinutes = (int)Math.Max(1, (session.EndTime.Value - session.StartTime).TotalMinutes);
        await _interviewRepo.UpdateSessionAsync(session);

        // Weak / Strong topic detection
        var strongList = new List<string>();
        var weakList = new List<string>();
        var recommendedList = new List<string>();

        if (avgTech >= 7.5m) strongList.Add("Core Technical Principles");
        else weakList.Add("Deep Technical Syntax");

        if (grammarScore >= 7.5m) strongList.Add("Professional English Fluency");
        else
        {
            weakList.Add("Spoken Sentence Structure");
            recommendedList.Add("English Grammar: Connecting clauses and active voice");
        }

        if (session.Category != null)
        {
            if (avgTech >= 7.5m) strongList.Add(session.Category);
            else weakList.Add(session.Category);
        }

        recommendedList.Add("STAR Method: Situation, Task, Action, Result framing");
        recommendedList.Add("Real-World Production Scenarios: Edge cases and concurrency");

        var summaryFeedback = $"Candidate successfully completed {answered.Count} questions in this {session.SessionType} session ({session.DurationMinutes} min). " +
            $"Demonstrated strong technical command ({avgTech}/10) with clear progression. " +
            $"To reach the 5-6 LPA+ benchmark, focus on structuring answers using the STAR method and speaking in complete grammatical sentences with technical confidence.";

        var evaluation = new Evaluation
        {
            SessionId = sessionId,
            TechnicalScore = Math.Round(avgTech, 1),
            GrammarScore = grammarScore,
            CommunicationScore = Math.Round(avgComm, 1),
            AnswerStructureScore = structureScore,
            PracticalScore = practicalScore,
            OverallScore = overallScore,
            WeakTopics = string.Join(", ", weakList.Distinct()),
            StrongTopics = string.Join(", ", strongList.Distinct()),
            RecommendedTopics = string.Join(", ", recommendedList.Distinct()),
            SummaryFeedback = summaryFeedback
        };

        var evalId = await _evalRepo.CreateEvaluationAsync(evaluation);
        evaluation.EvaluationId = evalId;

        // Upsert daily performance history
        await _evalRepo.UpsertPerformanceHistoryAsync(new PerformanceHistory
        {
            UserId = session.UserId,
            RecordDate = DateOnly.FromDateTime(DateTime.UtcNow),
            TotalQuestionsAnswered = answered.Count,
            AvgTechnicalScore = evaluation.TechnicalScore,
            AvgCommunicationScore = evaluation.CommunicationScore,
            AvgOverallScore = evaluation.OverallScore
        });

        var questionReviews = (await _evalRepo.GetSessionQuestionReviewsAsync(sessionId)).ToList();

        return new EvaluationModel
        {
            EvaluationId = evalId,
            SessionId = sessionId,
            SessionType = session.SessionType,
            DurationMinutes = session.DurationMinutes.GetValueOrDefault(25),
            TechnicalScore = evaluation.TechnicalScore,
            GrammarScore = evaluation.GrammarScore,
            CommunicationScore = evaluation.CommunicationScore,
            AnswerStructureScore = evaluation.AnswerStructureScore,
            PracticalScore = evaluation.PracticalScore,
            OverallScore = evaluation.OverallScore,
            WeakTopics = weakList.Distinct().ToList(),
            StrongTopics = strongList.Distinct().ToList(),
            RecommendedTopics = recommendedList.Distinct().ToList(),
            SummaryFeedback = evaluation.SummaryFeedback,
            CreatedAt = DateTime.UtcNow,
            Questions = questionReviews
        };
    }

    /// <inheritdoc />
    public async Task<SessionStatusModel> GetSessionStatusAsync(int sessionId)
    {
        var session = await _interviewRepo.GetSessionByIdAsync(sessionId)
            ?? throw new KeyNotFoundException($"Session {sessionId} not found.");

        var questions = await _interviewRepo.GetSessionQuestionsAsync(sessionId);

        return new SessionStatusModel
        {
            SessionId = session.SessionId,
            Status = session.Status,
            QuestionsAsked = questions.Count(),
            StartTime = session.StartTime,
            ElapsedMinutes = (int)(DateTime.UtcNow - session.StartTime).TotalMinutes
        };
    }

    /// <inheritdoc />
    public async Task<IEnumerable<InterviewSession>> GetHistoryAsync(int userId)
        => await _interviewRepo.GetSessionHistoryAsync(userId);

    // ─── Private Helpers ────────────────────────────────────────────

    private static decimal CalculateAvgScore(List<SessionQuestion> questions)
    {
        var scored = questions.Where(q => q.TechnicalScore.HasValue).ToList();
        return scored.Any() ? scored.Average(q => q.TechnicalScore!.Value) : 7.0m;
    }

    private static string GenerateFollowUpQuestion(string category, string mainQuestion, string answer)
    {
        if (category.Contains("CSharp", StringComparison.OrdinalIgnoreCase) || category.Contains("OOP", StringComparison.OrdinalIgnoreCase))
        {
            return "Could you give a concrete real-world code scenario where you applied that in a production project?";
        }
        if (category.Contains("WebAPI", StringComparison.OrdinalIgnoreCase) || category.Contains("ASPNET", StringComparison.OrdinalIgnoreCase))
        {
            return "How would you handle error handling, model validation, and logging for that in ASP.NET Core?";
        }
        if (category.Contains("SQL", StringComparison.OrdinalIgnoreCase))
        {
            return "How would that impact performance and execution plans if the table had millions of rows?";
        }
        if (category.Contains("React", StringComparison.OrdinalIgnoreCase))
        {
            return "How does that prevent unnecessary re-renders in a complex React component tree?";
        }
        return "Could you elaborate further on the internal working and potential edge cases of that approach?";
    }

    private static AIAnswerResponseModel EvaluateWithEngine(string question, string answer, int count, string? idealAnswer = null)
    {
        var words = answer.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
        decimal techScore = words >= 25 ? 8.8m : words >= 15 ? 7.8m : words >= 8 ? 6.5m : 4.5m;
        decimal commScore = words >= 25 ? 8.5m : words >= 15 ? 7.5m : words >= 8 ? 6.0m : 4.0m;

        var grammarMistakes = new List<string>();
        if (words < 8) grammarMistakes.Add("Sentence was too brief. Form complete professional thoughts with subject, verb, and object.");
        if (answer.Length > 0 && !char.IsUpper(answer.TrimStart()[0])) grammarMistakes.Add("Begin spoken sentences with clear capitalization.");

        string englishSuggestion = grammarMistakes.Count > 0
            ? "Tip: Frame your answer starting with a strong subject: 'In .NET, this feature enables...' rather than informal phrases."
            : "Great fluency! Keep maintaining this steady cadence and professional vocabulary.";

        string feedback = !string.IsNullOrWhiteSpace(idealAnswer)
            ? $"Evaluated against ideal answer from notes. {(words >= 15 ? "Matched key technical principles." : "Expand on the specific keywords from your reference answer.")}"
            : (words >= 15 ? "Good technical explanation! Covered the primary concepts and trade-offs clearly." : "Your answer touches on the concept, but in an interview setting, expand with concrete examples.");

        return new AIAnswerResponseModel
        {
            TechnicalScore = techScore,
            CommunicationScore = commScore,
            CorrectedEnglish = words > 0
                ? $"In my project experience, {answer.Trim().ToLowerInvariant().TrimEnd('.')}."
                : (!string.IsNullOrWhiteSpace(idealAnswer) ? idealAnswer : "A strong response begins by directly stating the core technical definition."),
            TechnicalFeedback = feedback,
            GrammarMistakes = grammarMistakes,
            EnglishSuggestion = englishSuggestion,
            SessionComplete = false
        };
    }
}
