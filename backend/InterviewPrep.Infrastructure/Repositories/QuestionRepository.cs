using Dapper;
using InterviewPrep.Core.Entities;
using InterviewPrep.Core.Interfaces.Repositories;
using InterviewPrep.Core.Models;
using InterviewPrep.Infrastructure.Data;

namespace InterviewPrep.Infrastructure.Repositories;

/// <summary>
/// Question bank repository implementation using Dapper.
/// Supports filtering, pagination, bulk insert, and status updates.
/// </summary>
public class QuestionRepository : IQuestionRepository
{
    private readonly DapperContext _context;

    public QuestionRepository(DapperContext context)
    {
        _context = context;
    }

    /// <inheritdoc />
    public async Task<IEnumerable<Question>> GetAllAsync(QuestionFilterModel filter)
    {
        // Build dynamic WHERE clause based on provided filters
        var conditions = new List<string> { "IsActive = 1" };
        var parameters = new DynamicParameters();

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            conditions.Add("(QuestionText LIKE @Search OR Tags LIKE @Search OR Category LIKE @Search)");
            parameters.Add("Search", $"%{filter.Search.Trim()}%");
        }
        if (!string.IsNullOrWhiteSpace(filter.Category))
        {
            conditions.Add("Category = @Category");
            parameters.Add("Category", filter.Category);
        }
        if (!string.IsNullOrWhiteSpace(filter.DifficultyLevel))
        {
            conditions.Add("DifficultyLevel = @DifficultyLevel");
            parameters.Add("DifficultyLevel", filter.DifficultyLevel);
        }
        if (!string.IsNullOrWhiteSpace(filter.PracticeStatus))
        {
            conditions.Add("PracticeStatus = @PracticeStatus");
            parameters.Add("PracticeStatus", filter.PracticeStatus);
        }
        if (!string.IsNullOrWhiteSpace(filter.QuestionType))
        {
            conditions.Add("QuestionType = @QuestionType");
            parameters.Add("QuestionType", filter.QuestionType);
        }

        var where = string.Join(" AND ", conditions);
        var offset = (filter.Page - 1) * filter.PageSize;
        parameters.Add("Offset", offset);
        parameters.Add("PageSize", filter.PageSize);

        var sql = $@"
            SELECT *
            FROM Questions
            WHERE {where}
            ORDER BY CreatedAt DESC
            OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY";

        using var conn = _context.CreateConnection();
        return await conn.QueryAsync<Question>(sql, parameters);
    }

    /// <inheritdoc />
    public async Task<Question?> GetByIdAsync(int questionId)
    {
        const string sql = "SELECT * FROM Questions WHERE QuestionId = @QuestionId AND IsActive = 1";
        using var conn = _context.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<Question>(sql, new { QuestionId = questionId });
    }

    /// <inheritdoc />
    public async Task<int> CreateAsync(Question question)
    {
        const string sql = @"
            INSERT INTO Questions
                (QuestionText, Category, DifficultyLevel, PracticeStatus, QuestionType,
                 CodeSnippet, ExpectedOutput, IdealAnswer, Tags)
            OUTPUT INSERTED.QuestionId
            VALUES
                (@QuestionText, @Category, @DifficultyLevel, @PracticeStatus, @QuestionType,
                 @CodeSnippet, @ExpectedOutput, @IdealAnswer, @Tags)";

        using var conn = _context.CreateConnection();
        return await conn.ExecuteScalarAsync<int>(sql, question);
    }

    /// <inheritdoc />
    public async Task<bool> UpdateAsync(Question question)
    {
        const string sql = @"
            UPDATE Questions SET
                QuestionText    = @QuestionText,
                Category        = @Category,
                DifficultyLevel = @DifficultyLevel,
                PracticeStatus  = @PracticeStatus,
                QuestionType    = @QuestionType,
                CodeSnippet     = @CodeSnippet,
                ExpectedOutput  = @ExpectedOutput,
                IdealAnswer     = @IdealAnswer,
                Tags            = @Tags,
                UpdatedAt       = GETDATE()
            WHERE QuestionId = @QuestionId AND IsActive = 1";

        using var conn = _context.CreateConnection();
        var rows = await conn.ExecuteAsync(sql, question);
        return rows > 0;
    }

    /// <inheritdoc />
    public async Task<bool> DeleteAsync(int questionId)
    {
        // Soft delete — keeps data for history
        const string sql = "UPDATE Questions SET IsActive = 0, UpdatedAt = GETDATE() WHERE QuestionId = @QuestionId";
        using var conn = _context.CreateConnection();
        var rows = await conn.ExecuteAsync(sql, new { QuestionId = questionId });
        return rows > 0;
    }

    /// <inheritdoc />
    public async Task<bool> UpdateStatusAsync(int questionId, string status)
    {
        const string sql = @"
            UPDATE Questions
            SET PracticeStatus = @Status, UpdatedAt = GETDATE()
            WHERE QuestionId = @QuestionId AND IsActive = 1";

        using var conn = _context.CreateConnection();
        var rows = await conn.ExecuteAsync(sql, new { QuestionId = questionId, Status = status });
        return rows > 0;
    }

    /// <inheritdoc />
    public async Task<IEnumerable<Question>> GetUnaskedQuestionsAsync(int sessionId, string? category, string difficultyLevel)
    {
        // Returns questions not yet asked in this session, ordered by difficulty.
        const string sql = @"
            SELECT q.*
            FROM Questions q
            WHERE q.IsActive = 1
              AND q.DifficultyLevel = @DifficultyLevel
              AND (@Category IS NULL OR q.Category = @Category)
              AND q.QuestionId NOT IN (
                  SELECT sq.QuestionId FROM SessionQuestions sq WHERE sq.SessionId = @SessionId
              )
            ORDER BY NEWID()";

        using var conn = _context.CreateConnection();
        return await conn.QueryAsync<Question>(sql, new
        {
            SessionId = sessionId,
            Category = category,
            DifficultyLevel = difficultyLevel
        });
    }

    /// <inheritdoc />
    public async Task<Question?> GetNextQuestionForUserAsync(
        int userId,
        int currentSessionId,
        IEnumerable<string>? categories,
        string difficultyLevel,
        string questionType,
        IEnumerable<string>? practiceStatuses = null)
    {
        using var conn = _context.CreateConnection();
        var catList = categories?.Where(c => !string.IsNullOrWhiteSpace(c)).ToList();
        bool filterCategories = catList != null && catList.Count > 0;
        string catClause = filterCategories ? "AND q.Category IN @Categories" : "";

        var statusList = practiceStatuses?.Where(s => !string.IsNullOrWhiteSpace(s)).ToList();
        bool filterStatuses = statusList != null && statusList.Count > 0;
        string statusClause = filterStatuses ? "AND q.PracticeStatus IN @PracticeStatuses" : "";

        // Prioritize uploaded/unpracticed questions first, then random within priority
        const string orderBy = @"
            ORDER BY
                CASE q.PracticeStatus
                    WHEN 'InterviewMaPuchay' THEN 0
                    WHEN 'NotPracticed'      THEN 1
                    ELSE 2
                END,
                NEWID()";

        const string notAskedForUser = @"
              AND q.QuestionId NOT IN (
                  SELECT sq.QuestionId
                  FROM SessionQuestions sq
                  INNER JOIN InterviewSessions s ON sq.SessionId = s.SessionId
                  WHERE s.UserId = @UserId
              )";

        const string notAskedInSession = @"
              AND q.QuestionId NOT IN (
                  SELECT sq.QuestionId FROM SessionQuestions sq WHERE sq.SessionId = @CurrentSessionId
              )";

        // Tiered selection:
        // 1-3: Never asked to this user in ANY session (exact -> any difficulty -> any type)
        // 4-5: Fallback to questions never asked in THIS current session (matching type -> any type)
        var tierConditions = new[]
        {
            $"AND q.QuestionType = @QuestionType AND q.DifficultyLevel = @DifficultyLevel {notAskedForUser}",
            $"AND q.QuestionType = @QuestionType {notAskedForUser}",
            notAskedForUser,
            $"AND q.QuestionType = @QuestionType {notAskedInSession}",
            notAskedInSession
        };

        var parameters = new
        {
            UserId = userId,
            CurrentSessionId = currentSessionId,
            Categories = catList,
            PracticeStatuses = statusList,
            DifficultyLevel = difficultyLevel,
            QuestionType = questionType
        };

        foreach (var tierCondition in tierConditions)
        {
            string sql = $@"
                SELECT TOP 1 q.*
                FROM Questions q
                WHERE q.IsActive = 1
                  {catClause}
                  {statusClause}
                  {tierCondition}
                {orderBy}";

            var question = await conn.QuerySingleOrDefaultAsync<Question>(sql, parameters);
            if (question != null) return question;
        }

        return null;
    }

    /// <inheritdoc />
    public async Task<int> BulkInsertAsync(IEnumerable<Question> questions)
    {
        const string sql = @"
            INSERT INTO Questions
                (QuestionText, Category, DifficultyLevel, PracticeStatus, QuestionType,
                 CodeSnippet, ExpectedOutput, IdealAnswer, Tags)
            VALUES
                (@QuestionText, @Category, @DifficultyLevel, @PracticeStatus, @QuestionType,
                 @CodeSnippet, @ExpectedOutput, @IdealAnswer, @Tags)";

        using var conn = _context.CreateConnection();
        return await conn.ExecuteAsync(sql, questions);
    }
}
