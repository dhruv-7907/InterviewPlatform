using Dapper;
using InterviewPrep.Core.Entities;
using InterviewPrep.Core.Interfaces.Repositories;
using InterviewPrep.Infrastructure.Data;

namespace InterviewPrep.Infrastructure.Repositories;

/// <summary>
/// User repository implementation using Dapper.
/// Handles user lookup and creation for JWT authentication.
/// </summary>
public class UserRepository : IUserRepository
{
    private readonly DapperContext _context;

    public UserRepository(DapperContext context)
    {
        _context = context;
    }

    /// <inheritdoc />
    public async Task<User?> GetByUsernameAsync(string username)
    {
        const string sql = @"
            SELECT UserId, Username, PasswordHash, CreatedAt
            FROM Users
            WHERE Username = @Username";

        using var conn = _context.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<User>(sql, new { Username = username });
    }

    /// <inheritdoc />
    public async Task<User?> GetByIdAsync(int userId)
    {
        const string sql = @"
            SELECT UserId, Username, PasswordHash, CreatedAt
            FROM Users
            WHERE UserId = @UserId";

        using var conn = _context.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<User>(sql, new { UserId = userId });
    }

    /// <inheritdoc />
    public async Task<int> CreateAsync(User user)
    {
        const string sql = @"
            INSERT INTO Users (Username, PasswordHash)
            OUTPUT INSERTED.UserId
            VALUES (@Username, @PasswordHash)";

        using var conn = _context.CreateConnection();
        return await conn.ExecuteScalarAsync<int>(sql, new
        {
            user.Username,
            user.PasswordHash
        });
    }
}
