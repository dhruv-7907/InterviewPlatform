using InterviewPrep.Core.Interfaces.Repositories;
using InterviewPrep.Core.Interfaces.Services;
using InterviewPrep.Infrastructure.Data;
using InterviewPrep.Infrastructure.Repositories;
using InterviewPrep.Infrastructure.Services;
using Microsoft.Extensions.DependencyInjection;

namespace InterviewPrep.Infrastructure;

/// <summary>
/// Extension method to register all Infrastructure-layer services with the DI container.
/// Called once from Program.cs to keep service registration clean.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services)
    {
        // ── Data ───────────────────────────────────────────────────
        services.AddSingleton<DapperContext>();

        // ── Repositories ──────────────────────────────────────────
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IQuestionRepository, QuestionRepository>();
        services.AddScoped<IInterviewRepository, InterviewRepository>();
        services.AddScoped<IEvaluationRepository, EvaluationRepository>();

        // ── Services ──────────────────────────────────────────────
        services.AddScoped<AuthService>();
        services.AddScoped<IInterviewService, InterviewService>();
        services.AddScoped<IEvaluationService, EvaluationService>();

        // Gemini AI — uses a named HttpClient for timeout configuration
        services.AddHttpClient<IAIService, GeminiAIService>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(60);
        });

        // PDF Q&A Parser Service
        services.AddHttpClient<IPdfParserService, PdfParserService>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(60);
        });

        return services;
    }
}
