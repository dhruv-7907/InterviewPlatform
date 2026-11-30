using Dapper;
using InterviewPrep.Core.Entities;
using InterviewPrep.Core.Interfaces.Repositories;
using InterviewPrep.Infrastructure.Data;

namespace InterviewPrep.Infrastructure.Repositories;

/// <summary>
/// Interview session and session-question repository implementation using Dapper.
/// </summary>
public class InterviewRepository : IInterviewRepository
{
    private readonly DapperContext _context;

    public InterviewRepository(DapperContext context)
    {
        _context = context;
    }

    // ─── Session ────────────────────────────────────────────────────

    /// <inheritdoc />
    public async Task<int> CreateSessionAsync(InterviewSession session)
    {
        const string sql = @"
            INSERT INTO InterviewSessions (UserId, SessionType, Category, StartTime, Status)
            OUTPUT INSERTED.SessionId
            VALUES (@UserId, @SessionType, @Category, @StartTime, @Status)";

        using var conn = _context.CreateConnection();
        return await conn.ExecuteScalarAsync<int>(sql, new
        {
            session.UserId,
            session.SessionType,
            session.Category,
            session.StartTime,
            session.Status
        });
    }

    /// <inheritdoc />
    public async Task<InterviewSession?> GetSessionByIdAsync(int sessionId)
    {
        const string sql = "SELECT * FROM InterviewSessions WHERE SessionId = @SessionId";
        using var conn = _context.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<InterviewSession>(sql, new { SessionId = sessionId });
    }

    /// <inheritdoc />
    public async Task<bool> UpdateSessionAsync(InterviewSession session)
    {
        const string sql = @"
            UPDATE InterviewSessions SET
                EndTime         = @EndTime,
                DurationMinutes = @DurationMinutes,
                Status          = @Status
            WHERE SessionId = @SessionId";

        using var conn = _context.CreateConnection();
        var rows = await conn.ExecuteAsync(sql, new
        {
            session.EndTime,
            session.DurationMinutes,
            session.Status,
            session.SessionId
        });
        return rows > 0;
    }

    /// <inheritdoc />
    public async Task<IEnumerable<InterviewSession>> GetSessionHistoryAsync(int userId)
    {
        const string sql = @"
            SELECT * FROM InterviewSessions
            WHERE UserId = @UserId
            ORDER BY StartTime DESC";

        using var conn = _context.CreateConnection();
        return await conn.QueryAsync<InterviewSession>(sql, new { UserId = userId });
    }

    // ─── Session Questions ───────────────────────────────────────────

    /// <inheritdoc />
    public async Task<int> AddSessionQuestionAsync(SessionQuestion sq)
    {
        const string sql = @"
            INSERT INTO SessionQuestions
                (SessionId, QuestionId, QuestionOrder, IsFollowUp, FollowUpText)
            OUTPUT INSERTED.SessionQuestionId
            VALUES
                (@SessionId, @QuestionId, @QuestionOrder, @IsFollowUp, @FollowUpText)";

        using var conn = _context.CreateConnection();
        return await conn.ExecuteScalarAsync<int>(sql, new
        {
            sq.SessionId,
            sq.QuestionId,
            sq.QuestionOrder,
            sq.IsFollowUp,
            sq.FollowUpText
        });
    }

    /// <inheritdoc />
    public async Task<SessionQuestion?> GetSessionQuestionByIdAsync(int sessionQuestionId)
    {
        const string sql = "SELECT * FROM SessionQuestions WHERE SessionQuestionId = @SessionQuestionId";
        using var conn = _context.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<SessionQuestion>(sql, new { SessionQuestionId = sessionQuestionId });
    }

    /// <inheritdoc />
    public async Task<bool> UpdateSessionQuestionAsync(SessionQuestion sq)
    {
        const string sql = @"
            UPDATE SessionQuestions SET
                UserAnswer         = @UserAnswer,
                AIFeedback         = @AIFeedback,
                TechnicalScore     = @TechnicalScore,
                CommunicationScore = @CommunicationScore
            WHERE SessionQuestionId = @SessionQuestionId";

        using var conn = _context.CreateConnection();
        var rows = await conn.ExecuteAsync(sql, new
        {
            sq.UserAnswer,
            sq.AIFeedback,
            sq.TechnicalScore,
            sq.CommunicationScore,
            sq.SessionQuestionId
        });
        return rows > 0;
    }

    /// <inheritdoc />
    public async Task<IEnumerable<SessionQuestion>> GetSessionQuestionsAsync(int sessionId)
    {
        const string sql = @"
            SELECT * FROM SessionQuestions
            WHERE SessionId = @SessionId
            ORDER BY QuestionOrder";

        using var conn = _context.CreateConnection();
        return await conn.QueryAsync<SessionQuestion>(sql, new { SessionId = sessionId });
    }
}
