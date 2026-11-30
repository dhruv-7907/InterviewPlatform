using InterviewPrep.Core.Entities;

namespace InterviewPrep.Core.Interfaces.Repositories;

/// <summary>
/// Data access contract for user operations.
/// </summary>
public interface IUserRepository
{
    Task<User?> GetByUsernameAsync(string username);
    Task<User?> GetByIdAsync(int userId);
    Task<int> CreateAsync(User user);
}
