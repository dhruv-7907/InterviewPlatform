using System.Text.Json;
using Dapper;
using InterviewPrep.Core.Entities;
using InterviewPrep.Core.Interfaces.Repositories;
using InterviewPrep.Core.Models;
using InterviewPrep.Infrastructure.Data;

namespace InterviewPrep.Infrastructure.Repositories;

/// <summary>
/// Evaluation and performance history repository implementation using Dapper.
/// </summary>
public class EvaluationRepository : IEvaluationRepository
{
    private readonly DapperContext _context;

    public EvaluationRepository(DapperContext context)
    {
        _context = context;
    }

    /// <inheritdoc />
    public async Task<int> CreateEvaluationAsync(Evaluation evaluation)
    {
        const string sql = @"
            INSERT INTO Evaluations
                (SessionId, TechnicalScore, GrammarScore, CommunicationScore,
                 AnswerStructureScore, PracticalScore, OverallScore,
                 WeakTopics, StrongTopics, RecommendedTopics, SummaryFeedback, EnglishLearningPlan)
            OUTPUT INSERTED.EvaluationId
            VALUES
                (@SessionId, @TechnicalScore, @GrammarScore, @CommunicationScore,
                 @AnswerStructureScore, @PracticalScore, @OverallScore,
                 @WeakTopics, @StrongTopics, @RecommendedTopics, @SummaryFeedback, @EnglishLearningPlan)";

        using var conn = _context.CreateConnection();
        return await conn.ExecuteScalarAsync<int>(sql, evaluation);
    }

    /// <inheritdoc />
    public async Task<Evaluation?> GetEvaluationBySessionIdAsync(int sessionId)
    {
        const string sql = "SELECT * FROM Evaluations WHERE SessionId = @SessionId";
        using var conn = _context.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<Evaluation>(sql, new { SessionId = sessionId });
    }

    /// <inheritdoc />
    public async Task<IEnumerable<EvaluationSummaryModel>> GetEvaluationHistoryAsync(int userId)
    {
        const string sql = @"
            SELECT e.EvaluationId, e.SessionId, s.SessionType, e.OverallScore, e.CreatedAt
            FROM Evaluations e
            INNER JOIN InterviewSessions s ON e.SessionId = s.SessionId
            WHERE s.UserId = @UserId
            ORDER BY e.CreatedAt DESC";

        using var conn = _context.CreateConnection();
        return await conn.QueryAsync<EvaluationSummaryModel>(sql, new { UserId = userId });
    }

    /// <inheritdoc />
    public async Task<IEnumerable<QuestionReviewModel>> GetSessionQuestionReviewsAsync(int sessionId)
    {
        const string sql = @"
            SELECT
                sq.SessionQuestionId,
                sq.QuestionOrder,
                COALESCE(sq.FollowUpText, q.QuestionText) AS QuestionText,
                q.Category,
                q.DifficultyLevel,
                q.QuestionType,
                q.CodeSnippet,
                q.ExpectedOutput,
                q.IdealAnswer,
                sq.IsFollowUp,
                sq.FollowUpText,
                sq.UserAnswer,
                sq.AIFeedback,
                sq.ConceptStatus,
                sq.CoveredConcepts,
                sq.MissedConcepts,
                sq.GrammarMistakes,
                sq.CorrectedEnglish,
                sq.EnglishSuggestion,
                sq.TechnicalScore,
                sq.CommunicationScore
            FROM SessionQuestions sq
            INNER JOIN Questions q ON sq.QuestionId = q.QuestionId
            WHERE sq.SessionId = @SessionId
            ORDER BY sq.QuestionOrder";

        using var conn = _context.CreateConnection();
        var rows = await conn.QueryAsync<QuestionReviewRow>(sql, new { SessionId = sessionId });
        return rows.Select(r => new QuestionReviewModel
        {
            SessionQuestionId  = r.SessionQuestionId,
            QuestionOrder      = r.QuestionOrder,
            QuestionText       = r.QuestionText,
            Category           = r.Category,
            DifficultyLevel    = r.DifficultyLevel,
            QuestionType       = r.QuestionType,
            CodeSnippet        = r.CodeSnippet,
            ExpectedOutput     = r.ExpectedOutput,
            IdealAnswer        = r.IdealAnswer,
            IsFollowUp         = r.IsFollowUp,
            FollowUpText       = r.FollowUpText,
            UserAnswer         = r.UserAnswer,
            AIFeedback         = r.AIFeedback,
            ConceptStatus      = r.ConceptStatus,
            CoveredConcepts    = DeserializeStringList(r.CoveredConcepts),
            MissedConcepts     = DeserializeStringList(r.MissedConcepts),
            GrammarMistakes    = DeserializeStringList(r.GrammarMistakes),
            CorrectedEnglish   = r.CorrectedEnglish,
            EnglishSuggestion  = r.EnglishSuggestion,
            TechnicalScore     = r.TechnicalScore,
            CommunicationScore = r.CommunicationScore
        }).ToList();
    }

    private static List<string> DeserializeStringList(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return new List<string>();
        try
        {
            return JsonSerializer.Deserialize<List<string>>(json) ?? new List<string>();
        }
        catch
        {
            return new List<string>();
        }
    }

    private sealed class QuestionReviewRow
    {
        public int SessionQuestionId { get; set; }
        public int QuestionOrder { get; set; }
        public string QuestionText { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string DifficultyLevel { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public string? CodeSnippet { get; set; }
        public string? ExpectedOutput { get; set; }
        public string? IdealAnswer { get; set; }
        public bool IsFollowUp { get; set; }
        public string? FollowUpText { get; set; }
        public string? UserAnswer { get; set; }
        public string? AIFeedback { get; set; }
        public string? ConceptStatus { get; set; }
        public string? CoveredConcepts { get; set; }
        public string? MissedConcepts { get; set; }
        public string? GrammarMistakes { get; set; }
        public string? CorrectedEnglish { get; set; }
        public string? EnglishSuggestion { get; set; }
        public decimal? TechnicalScore { get; set; }
        public decimal? CommunicationScore { get; set; }
    }

    /// <inheritdoc />
    public async Task UpsertPerformanceHistoryAsync(PerformanceHistory history)
    {
        // Uses MERGE to insert or update the daily record (unique constraint on UserId + RecordDate).
        const string sql = @"
            MERGE PerformanceHistory AS target
            USING (SELECT @UserId AS UserId, @RecordDate AS RecordDate) AS source
                ON target.UserId = source.UserId AND target.RecordDate = source.RecordDate
            WHEN MATCHED THEN
                UPDATE SET
                    SessionsCompleted      = target.SessionsCompleted + 1,
                    TotalQuestionsAnswered = target.TotalQuestionsAnswered + @TotalQuestionsAnswered,
                    AvgTechnicalScore      = @AvgTechnicalScore,
                    AvgCommunicationScore  = @AvgCommunicationScore,
                    AvgOverallScore        = @AvgOverallScore
            WHEN NOT MATCHED THEN
                INSERT (UserId, RecordDate, SessionsCompleted, TotalQuestionsAnswered,
                        AvgTechnicalScore, AvgCommunicationScore, AvgOverallScore)
                VALUES (@UserId, @RecordDate, 1, @TotalQuestionsAnswered,
                        @AvgTechnicalScore, @AvgCommunicationScore, @AvgOverallScore);";

        using var conn = _context.CreateConnection();
        await conn.ExecuteAsync(sql, new
        {
            history.UserId,
            history.RecordDate,
            history.TotalQuestionsAnswered,
            history.AvgTechnicalScore,
            history.AvgCommunicationScore,
            history.AvgOverallScore
        });
    }

    /// <inheritdoc />
    public async Task<IEnumerable<PerformanceHistory>> GetPerformanceHistoryAsync(int userId, int days = 7)
    {
        const string sql = @"
            SELECT * FROM PerformanceHistory
            WHERE UserId = @UserId
              AND RecordDate >= CAST(DATEADD(DAY, -@Days, GETDATE()) AS DATE)
            ORDER BY RecordDate DESC";

        using var conn = _context.CreateConnection();
        return await conn.QueryAsync<PerformanceHistory>(sql, new { UserId = userId, Days = days });
    }

    /// <inheritdoc />
    public async Task<IEnumerable<TopicProgressModel>> GetTopicProgressAsync(int userId)
    {
        const string sql = @"
            SELECT
                q.Category AS Topic,
                COUNT(sq.SessionQuestionId) AS TotalQuestions,
                CAST(AVG(sq.TechnicalScore) AS DECIMAL(4,2)) AS AverageScore,
                CAST(MAX(sq.TechnicalScore) AS DECIMAL(4,2)) AS LatestScore
            FROM SessionQuestions sq
            INNER JOIN InterviewSessions s ON sq.SessionId = s.SessionId
            INNER JOIN Questions q ON sq.QuestionId = q.QuestionId
            WHERE s.UserId = @UserId AND sq.TechnicalScore IS NOT NULL
            GROUP BY q.Category
            ORDER BY TotalQuestions DESC";

        using var conn = _context.CreateConnection();
        var list = (await conn.QueryAsync<TopicProgressModel>(sql, new { UserId = userId })).ToList();

        // Calculate Trend & Mastery Level
        foreach (var item in list)
        {
            var score = item.AverageScore.GetValueOrDefault(0);
            if (score >= 8.0m)
            {
                item.MasteryLevel = "Mastered";
                item.Trend = "Mastered";
            }
            else if (score >= 6.5m)
            {
                item.MasteryLevel = "Proficient";
                item.Trend = "Improving";
            }
            else
            {
                item.MasteryLevel = "Needs Practice";
                item.Trend = "NeedsPractice";
            }
        }

        return list;
    }
}
