using System.Text;
using InterviewPrep.API.Hubs;
using InterviewPrep.API.Middleware;
using InterviewPrep.Infrastructure;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Serilog;

// ─── Serilog Bootstrap Logger ──────────────────────────────────────────────
// Used during host startup before full DI is ready.
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("Starting InterviewPrep API...");

    var builder = WebApplication.CreateBuilder(args);

    // ─── Serilog Full Configuration ─────────────────────────────────────────
    builder.Host.UseSerilog((context, services, configuration) =>
    {
        configuration
            .ReadFrom.Configuration(context.Configuration)
            .ReadFrom.Services(services)
            .Enrich.FromLogContext()
            .WriteTo.Console()
            .WriteTo.File(
                path: "logs/interviewprep-.log",
                rollingInterval: RollingInterval.Day,
                retainedFileCountLimit: 7,
                outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss} [{Level:u3}] {Message:lj}{NewLine}{Exception}"
            );
    });

    // ─── Controllers ────────────────────────────────────────────────────────
    builder.Services.AddControllers();

    // ─── Infrastructure (Dapper, Repos, Services) ───────────────────────────
    builder.Services.AddInfrastructure();

    // ─── JWT Authentication ─────────────────────────────────────────────────
    var jwtSettings = builder.Configuration.GetSection("Jwt");
    var key = Encoding.UTF8.GetBytes(jwtSettings["Key"]!);

    builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme    = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer           = true,
            ValidateAudience         = true,
            ValidateLifetime         = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer              = jwtSettings["Issuer"],
            ValidAudience            = jwtSettings["Audience"],
            IssuerSigningKey         = new SymmetricSecurityKey(key),
            ClockSkew                = TimeSpan.Zero  // No grace period on token expiry
        };

        // Allow JWT from SignalR query string (for hub connections)
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                var path = context.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            }
        };
    });

    builder.Services.AddAuthorization();

    // ─── SignalR ─────────────────────────────────────────────────────────────
    builder.Services.AddSignalR();

    // ─── CORS (allow React Vite dev server) ─────────────────────────────────
    builder.Services.AddCors(options =>
    {
        options.AddPolicy("ReactApp", policy =>
        {
            policy
                .WithOrigins(
                    "http://localhost:5173",  // Vite default
                    "http://localhost:3000"   // fallback
                )
                .AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials();         // Required for SignalR
        });
    });

    // ─── Build App ───────────────────────────────────────────────────────────
    var app = builder.Build();

    // ─── Middleware Pipeline ─────────────────────────────────────────────────
    // Order matters: exception handler must be first.
    app.UseMiddleware<ExceptionMiddleware>();

    app.UseSerilogRequestLogging(options =>
    {
        options.MessageTemplate = "HTTP {RequestMethod} {RequestPath} responded {StatusCode} in {Elapsed:0.0000}ms";
    });

    app.UseCors("ReactApp");

    app.UseAuthentication();
    app.UseAuthorization();

    app.MapControllers();

    // SignalR hub endpoint
    app.MapHub<InterviewHub>("/hubs/interview");

    Log.Information("InterviewPrep API ready. Listening on configured ports.");
    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Application failed to start.");
    return 1;
}
finally
{
    Log.CloseAndFlush();
}

return 0;
