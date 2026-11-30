using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging;

namespace InterviewPrep.API.Hubs;

/// <summary>
/// SignalR hub for real-time interview transcript streaming.
/// Clients join a session group and receive live AI responses and transcripts.
/// Full usage: Phase 2 (Voice Prototype).
/// </summary>
public class InterviewHub : Hub
{
    private readonly ILogger<InterviewHub> _logger;

    public InterviewHub(ILogger<InterviewHub> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// Client calls this to join a session-specific group for targeted broadcasts.
    /// </summary>
    public async Task JoinSession(string sessionId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"session-{sessionId}");
        _logger.LogInformation("Client {ConnectionId} joined session group {SessionId}.",
            Context.ConnectionId, sessionId);
    }

    /// <summary>
    /// Client calls this when leaving or ending a session.
    /// </summary>
    public async Task LeaveSession(string sessionId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"session-{sessionId}");
        _logger.LogInformation("Client {ConnectionId} left session group {SessionId}.",
            Context.ConnectionId, sessionId);
    }

    /// <summary>
    /// Broadcasts live transcript text to all members of a session group.
    /// Called by the server when a new transcript chunk is available.
    /// </summary>
    public async Task SendTranscript(string sessionId, string speaker, string text)
    {
        await Clients.Group($"session-{sessionId}")
            .SendAsync("ReceiveTranscript", speaker, text);
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        _logger.LogInformation("Client {ConnectionId} disconnected.", Context.ConnectionId);
        await base.OnDisconnectedAsync(exception);
    }
}
