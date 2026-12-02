using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.RegularExpressions;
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
    private static readonly ConcurrentDictionary<int, List<string>> _sessionStatusFilters = new();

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

        // Resolve selected practice statuses (supports multi-select)
        var selectedStatuses = model.PracticeStatuses?
            .Where(s => !string.IsNullOrWhiteSpace(s) && s != "All")
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList() ?? new List<string>();
        if (selectedStatuses.Count == 0 && !string.IsNullOrWhiteSpace(model.PracticeStatus) && model.PracticeStatus != "All")
        {
            selectedStatuses.Add(model.PracticeStatus);
        }
        string? practiceStatusesDisplay = selectedStatuses.Count > 0 ? string.Join(",", selectedStatuses) : null;

        // 2. Create session
        var session = new InterviewSession
        {
            UserId = userId,
            SessionType = model.SessionType,
            Category = categoryDisplay,
            PracticeStatuses = practiceStatusesDisplay,
            StartTime = DateTime.UtcNow,
            Status = "InProgress"
        };
        var sessionId = await _interviewRepo.CreateSessionAsync(session);
        if (selectedStatuses.Count > 0)
        {
            _sessionStatusFilters[sessionId] = selectedStatuses;
        }

        // 3. Select initial warmup question:
        // Starts with Easy Theory question, deduplicated across all past sessions for this user.
        var firstQ = await _questionRepo.GetNextQuestionForUserAsync(
            userId,
            sessionId,
            selectedCats.Count > 0 ? selectedCats : null,
            "Easy",
            "Theory",
            selectedStatuses.Count > 0 ? selectedStatuses : null);

        if (firstQ == null)
            throw new InvalidOperationException("No questions available in the question bank for the selected filters. Please adjust your selection or add questions first.");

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

        // Save candidate's answer, concept check, English coaching, and score
        currentSq.UserAnswer = model.UserAnswer;
        currentSq.AIFeedback = aiResult.TechnicalFeedback;
        currentSq.ConceptStatus = aiResult.ConceptStatus;
        currentSq.CoveredConcepts = JsonSerializer.Serialize(aiResult.CoveredConcepts ?? new List<string>());
        currentSq.MissedConcepts = JsonSerializer.Serialize(aiResult.MissedConcepts ?? new List<string>());
        currentSq.GrammarMistakes = JsonSerializer.Serialize(aiResult.GrammarMistakes ?? new List<string>());
        currentSq.CorrectedEnglish = aiResult.CorrectedEnglish;
        currentSq.EnglishSuggestion = aiResult.EnglishSuggestion;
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

        // Always advance strictly to the next unasked Question Bank question (never inject hardcoded out-of-bank follow-ups)
        // ─── Adaptive Difficulty Escalation ───────────────────────────
        // Escalate difficulty based on candidate's rolling average
        var currentAvg = (aiResult.TechnicalScore + aiResult.CommunicationScore) / 2m;
        string nextDifficulty = currentAvg >= 7.8m ? "Hard" : currentAvg >= 6.0m ? "Medium" : "Easy";
        string targetType = isPracticalPhase ? "Practical" : "Theory";

        var sessionCats = !string.IsNullOrWhiteSpace(session.Category)
            ? session.Category.Split(',', StringSplitOptions.RemoveEmptyEntries).ToList()
            : null;

        var sessionStatuses = !string.IsNullOrWhiteSpace(session.PracticeStatuses)
            ? session.PracticeStatuses.Split(',', StringSplitOptions.RemoveEmptyEntries).ToList()
            : (_sessionStatusFilters.TryGetValue(sessionId, out var cachedStatuses) ? cachedStatuses : null);

        // Query next deduplicated question for this user across selected categories and practice statuses
        var nextQ = await _questionRepo.GetNextQuestionForUserAsync(
            session.UserId, sessionId, sessionCats, nextDifficulty, targetType, sessionStatuses);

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
        _sessionStatusFilters.TryRemove(sessionId, out _);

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

        // Fetch question reviews first so we have QuestionText + IdealAnswer + persisted GrammarMistakes
        var questionReviews = (await _evalRepo.GetSessionQuestionReviewsAsync(sessionId)).ToList();
        var answeredReviews = questionReviews.Where(r => r.TechnicalScore.HasValue || !string.IsNullOrWhiteSpace(r.UserAnswer)).ToList();

        var strongList = new List<string>();
        var weakList = new List<string>();
        var recommendedList = new List<string>();
        var englishLearningPlan = new List<EnglishLearningTopicModel>();
        string summaryFeedback = string.Empty;

        // Try AI-powered session synthesis (cross-question concept accuracy + English learning plan)
        if (answeredReviews.Count > 0)
        {
            var qaInputs = answeredReviews.Select(r => new SessionQuestionEvalInput
            {
                Question           = r.QuestionText,
                Answer             = r.UserAnswer ?? string.Empty,
                IdealAnswer        = r.IdealAnswer,
                ConceptStatus      = r.ConceptStatus,
                TechnicalScore     = r.TechnicalScore ?? avgTech,
                CommunicationScore = r.CommunicationScore ?? avgComm,
                GrammarMistakes    = r.GrammarMistakes
            }).ToList();

            try
            {
                var aiEval = await _aiService.GenerateSessionEvaluationAsync(qaInputs, session.Category ?? "FullStack");
                if (aiEval.TechnicalScore.HasValue) avgTech = aiEval.TechnicalScore.Value;
                if (aiEval.GrammarScore.HasValue) grammarScore = aiEval.GrammarScore.Value;
                if (aiEval.CommunicationScore.HasValue) avgComm = aiEval.CommunicationScore.Value;
                if (aiEval.AnswerStructureScore.HasValue) structureScore = aiEval.AnswerStructureScore.Value;
                if (aiEval.PracticalScore.HasValue) practicalScore = aiEval.PracticalScore.Value;
                if (aiEval.OverallScore.HasValue) overallScore = aiEval.OverallScore.Value;

                if (aiEval.StrongTopics.Count > 0) strongList.AddRange(aiEval.StrongTopics);
                if (aiEval.WeakTopics.Count > 0) weakList.AddRange(aiEval.WeakTopics);
                if (aiEval.RecommendedTopics.Count > 0) recommendedList.AddRange(aiEval.RecommendedTopics);
                if (!string.IsNullOrWhiteSpace(aiEval.SummaryFeedback)) summaryFeedback = aiEval.SummaryFeedback;
                if (aiEval.EnglishLearningPlan.Count > 0) englishLearningPlan.AddRange(aiEval.EnglishLearningPlan);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Session-level Gemini evaluation failed; building aggregated fallback report.");
            }
        }

        // Fill any gaps with deterministic aggregation from actual session results
        if (strongList.Count == 0 && weakList.Count == 0)
        {
            if (avgTech >= 7.5m) strongList.Add("Core Technical Concepts");
            else weakList.Add("Core Technical Concept Depth");

            if (grammarScore >= 7.5m) strongList.Add("Spoken English Fluency");
            else weakList.Add("English Grammar & Sentence Structure");

            if (!string.IsNullOrWhiteSpace(session.Category))
            {
                if (avgTech >= 7.5m) strongList.Add(session.Category);
                else weakList.Add(session.Category);
            }
        }

        if (recommendedList.Count == 0)
        {
            var missedAll = answeredReviews.SelectMany(r => r.MissedConcepts).Distinct().Take(3).ToList();
            foreach (var missed in missedAll)
                recommendedList.Add($"Review concept: {missed}");

            recommendedList.Add("STAR Method: Situation, Task, Action, Result framing");
        }

        if (englishLearningPlan.Count == 0)
        {
            englishLearningPlan = BuildFallbackEnglishLearningPlan(answeredReviews);
        }

        if (string.IsNullOrWhiteSpace(summaryFeedback))
        {
            var correctConcepts = answeredReviews.Count(r => string.Equals(r.ConceptStatus, "Correct", StringComparison.OrdinalIgnoreCase));
            summaryFeedback =
                $"You completed {answered.Count} questions in this {session.SessionType} session ({session.DurationMinutes} min). " +
                $"Concept check: {correctConcepts}/{Math.Max(1, answeredReviews.Count)} answers matched the core concepts from your reference notes (Technical: {Math.Round(avgTech, 1)}/10). " +
                $"Focus on the English grammar tips below to express your technical knowledge clearly and naturally.";
        }

        var evaluation = new Evaluation
        {
            SessionId = sessionId,
            TechnicalScore = Math.Round(avgTech, 1),
            GrammarScore = Math.Round(grammarScore, 1),
            CommunicationScore = Math.Round(avgComm, 1),
            AnswerStructureScore = Math.Round(structureScore, 1),
            PracticalScore = Math.Round(practicalScore, 1),
            OverallScore = Math.Round(overallScore, 1),
            WeakTopics = string.Join(", ", weakList.Distinct()),
            StrongTopics = string.Join(", ", strongList.Distinct()),
            RecommendedTopics = string.Join(", ", recommendedList.Distinct()),
            SummaryFeedback = summaryFeedback,
            EnglishLearningPlan = JsonSerializer.Serialize(englishLearningPlan)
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
            EnglishLearningPlan = englishLearningPlan,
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

    /// <inheritdoc />
    public async Task<TranscribeAudioResultModel> TranscribeAudioAsync(
        byte[] audioBytes,
        string mimeType,
        string? questionText = null,
        string? category = null,
        string? roughTranscript = null)
    {
        try
        {
            var transcript = await _aiService.TranscribeAudioAsync(
                audioBytes,
                mimeType,
                questionText,
                category,
                roughTranscript);

            if (!string.IsNullOrWhiteSpace(transcript))
            {
                return new TranscribeAudioResultModel
                {
                    Transcript = transcript,
                    UsedAi = true
                };
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "AI audio transcription failed; keeping browser speech transcript.");
        }

        return new TranscribeAudioResultModel
        {
            Transcript = roughTranscript ?? string.Empty,
            UsedAi = false
        };
    }

    // ─── Private Helpers ────────────────────────────────────────────

    private static decimal CalculateAvgScore(List<SessionQuestion> questions)
    {
        var scored = questions.Where(q => q.TechnicalScore.HasValue).ToList();
        return scored.Any() ? scored.Average(q => q.TechnicalScore!.Value) : 7.0m;
    }

    private static AIAnswerResponseModel EvaluateWithEngine(string question, string answer, int count, string? idealAnswer = null)
    {
        var words = answer.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
        var coveredConcepts = new List<string>();
        var missedConcepts = new List<string>();
        string conceptStatus;
        decimal techScore;

        if (!string.IsNullOrWhiteSpace(idealAnswer))
        {
            var keywords = ExtractKeyConcepts(idealAnswer);
            var lowerAnswer = answer.ToLowerInvariant();
            foreach (var kw in keywords)
            {
                if (lowerAnswer.Contains(kw.ToLowerInvariant()))
                    coveredConcepts.Add(kw);
                else
                    missedConcepts.Add(kw);
            }

            double ratio = keywords.Count > 0 ? (double)coveredConcepts.Count / keywords.Count : (words >= 12 ? 0.8 : 0.4);
            if (ratio >= 0.6)
            {
                conceptStatus = "Correct";
                techScore = Math.Clamp((decimal)(7.5 + ratio * 2.0), 7.5m, 9.5m);
            }
            else if (ratio >= 0.25 || words >= 12)
            {
                conceptStatus = "Partial";
                techScore = Math.Clamp((decimal)(5.0 + ratio * 3.0), 5.0m, 7.2m);
            }
            else
            {
                conceptStatus = "Incorrect";
                techScore = 3.5m;
            }
        }
        else
        {
            techScore = words >= 25 ? 8.5m : words >= 15 ? 7.5m : words >= 8 ? 6.2m : 4.2m;
            conceptStatus = techScore >= 7.5m ? "Correct" : techScore >= 5.5m ? "Partial" : "Incorrect";
        }

        // Lightweight English grammar mistake checks for offline fallback
        var grammarMistakes = new List<string>();
        var suggestions = new List<string>();

        if (Regex.IsMatch(answer, @"\buse to\b", RegexOptions.IgnoreCase) &&
            !Regex.IsMatch(answer, @"\b(did|didn't|did not)\s+use to\b", RegexOptions.IgnoreCase))
        {
            grammarMistakes.Add("Used 'use to' without 'did': change 'use to' -> 'used to' when describing a past habit or state.");
            suggestions.Add("Rule ('used to' vs 'use to'): Use 'used to' in normal past statements (e.g., 'I used to build APIs'). Use 'use to' ONLY after 'did' or 'didn't' (e.g., 'Did you use to...').");
        }

        if (Regex.IsMatch(answer, @"\bI is\b|\bhe are\b|\bshe are\b|\bthey was\b|\bwe was\b", RegexOptions.IgnoreCase))
        {
            grammarMistakes.Add("Subject-verb mismatch detected (e.g., 'I is' -> 'I am', 'they was' -> 'they were').");
            suggestions.Add("Match singular subjects with singular verbs ('I am', 'he/she is', 'they were').");
        }

        if (Regex.IsMatch(answer, @"\bdidn't\s+(made|went|did|had|wrote|used)\b", RegexOptions.IgnoreCase))
        {
            grammarMistakes.Add("Used past-tense verb after 'didn't' (e.g., 'didn't made' -> 'didn't make').");
            suggestions.Add("After 'did' or 'didn't', always use the base form (V1) of the verb.");
        }

        if (words < 8)
        {
            grammarMistakes.Add("Answer was very short; form complete sentences with subject + verb + object.");
        }

        decimal commScore = Math.Max(4.0m, (words >= 20 ? 8.2m : words >= 10 ? 7.0m : 5.5m) - (grammarMistakes.Count * 0.7m));

        string englishSuggestion = suggestions.Count > 0
            ? string.Join(" ", suggestions)
            : (grammarMistakes.Count > 0
                ? "Frame your answer with a clear subject and verb, e.g., 'In my previous project, I implemented...'"
                : "Good sentence clarity! Continue speaking in complete, confident sentences.");

        string feedback = !string.IsNullOrWhiteSpace(idealAnswer)
            ? $"Concept Status: {conceptStatus}. Matched {coveredConcepts.Count} key point(s) from your uploaded reference answer" +
              (missedConcepts.Count > 0 ? $"; missed: {string.Join(", ", missedConcepts.Take(4))}." : ".")
            : (words >= 15 ? "Good technical explanation covering the main idea." : "Your answer touches on the concept, but expand with specific technical details and an example.");

        return new AIAnswerResponseModel
        {
            TechnicalScore = Math.Round(techScore, 1),
            CommunicationScore = Math.Round(commScore, 1),
            ConceptStatus = conceptStatus,
            CoveredConcepts = coveredConcepts.Take(5).ToList(),
            MissedConcepts = missedConcepts.Take(5).ToList(),
            CorrectedEnglish = words > 0
                ? char.ToUpperInvariant(answer.Trim()[0]) + answer.Trim().Substring(1).TrimEnd('.') + "."
                : (!string.IsNullOrWhiteSpace(idealAnswer) ? idealAnswer : "A strong response begins by directly stating the core technical definition."),
            TechnicalFeedback = feedback,
            GrammarMistakes = grammarMistakes,
            EnglishSuggestion = englishSuggestion,
            SessionComplete = false
        };
    }

    private static List<string> ExtractKeyConcepts(string idealAnswer)
    {
        var stopWords = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "the","and","for","with","that","this","from","into","have","has","are","was","were",
            "can","could","will","would","should","about","which","when","where","used","using",
            "use","between","only","also","more","than","such","they","their","there","what"
        };

        return Regex.Matches(idealAnswer, @"[A-Za-z0-9#+.]{3,}")
            .Select(m => m.Value.Trim('.'))
            .Where(w => !stopWords.Contains(w))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(8)
            .ToList();
    }

    private static List<EnglishLearningTopicModel> BuildFallbackEnglishLearningPlan(List<QuestionReviewModel> reviews)
    {
        var plan = new List<EnglishLearningTopicModel>();
        var allMistakes = reviews.SelectMany(r => r.GrammarMistakes).ToList();

        if (allMistakes.Any(m => m.Contains("use to", StringComparison.OrdinalIgnoreCase)))
        {
            plan.Add(new EnglishLearningTopicModel
            {
                Topic = "\"used to\" vs \"use to\"",
                RuleExplanation = "Use 'used to' (with -d) for past habits or past situations. Use 'use to' (without -d) only when 'did' or 'didn't' is already in the sentence.",
                WhenToUse = "Statement: 'I used to work with Web API.' | Question/Negative: 'Did you use to work there?' / 'I didn't use to use async.'",
                MistakeExample = "I use to write stored procedures.",
                CorrectedExample = "I used to write stored procedures."
            });
        }

        foreach (var review in reviews)
        {
            if (review.GrammarMistakes.Count > 0 && plan.Count < 4)
            {
                plan.Add(new EnglishLearningTopicModel
                {
                    Topic = $"Sentence Correction (Q#{review.QuestionOrder})",
                    RuleExplanation = review.EnglishSuggestion ?? "Review verb tense and sentence structure in this answer.",
                    WhenToUse = "Speak in complete subject + verb + object sentences and keep your tense consistent.",
                    MistakeExample = review.UserAnswer,
                    CorrectedExample = review.CorrectedEnglish
                });
            }
        }

        if (plan.Count == 0)
        {
            plan.Add(new EnglishLearningTopicModel
            {
                Topic = "Interview Phrasing & Clarity",
                RuleExplanation = "No major grammar errors were detected. Focus on crisp transition words like 'First', 'For example', and 'As a result'.",
                WhenToUse = "Use structured connectors when moving from definition to real project examples.",
                MistakeExample = null,
                CorrectedExample = "In my project, I used dependency injection to keep services loosely coupled and easy to unit test."
            });
        }

        return plan;
    }
}
