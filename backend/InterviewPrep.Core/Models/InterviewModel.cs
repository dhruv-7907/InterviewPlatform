using System.ComponentModel.DataAnnotations;

namespace InterviewPrep.Core.Models;

/// <summary>
/// Request to start a new interview session.
/// </summary>
public class StartInterviewModel
{
    [Required(ErrorMessage = "SessionType (Morning/Evening) is required.")]
    public string SessionType { get; set; } = string.Empty;

    public string? Category { get; set; }
    public List<string>? Categories { get; set; }
    public string? PracticeStatus { get; set; }
    public List<string>? PracticeStatuses { get; set; }
}

/// <summary>
/// Request to submit a user answer during a live session.
/// </summary>
public class SubmitAnswerModel
{
    [Required]
    public int SessionQuestionId { get; set; }

    [Required(ErrorMessage = "Answer cannot be empty.")]
    public string UserAnswer { get; set; } = string.Empty;
}

/// <summary>
/// Result returned when starting a new interview session.
/// </summary>
public class StartSessionResultModel
{
    public int SessionId { get; set; }
    public int SessionQuestionId { get; set; }
    public string FirstQuestion { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string DifficultyLevel { get; set; } = string.Empty;
    public string QuestionType { get; set; } = "Theory";
    public string? CodeSnippet { get; set; }
    public string? ExpectedOutput { get; set; }
    public string SessionType { get; set; } = string.Empty;
}

/// <summary>
/// The AI response returned after evaluating a single answer.
/// Maps directly to the Gemini JSON response format with adaptive engine metadata.
/// </summary>
public class AIAnswerResponseModel
{
    public string NextQuestion { get; set; } = string.Empty;
    public int NextSessionQuestionId { get; set; }
    public bool IsFollowUp { get; set; }
    public decimal TechnicalScore { get; set; }
    public decimal CommunicationScore { get; set; }
    public string CorrectedEnglish { get; set; } = string.Empty;
    public string TechnicalFeedback { get; set; } = string.Empty;
    public string ConceptStatus { get; set; } = "Partial";
    public List<string> CoveredConcepts { get; set; } = new();
    public List<string> MissedConcepts { get; set; } = new();
    public List<string> GrammarMistakes { get; set; } = new();
    public string? EnglishSuggestion { get; set; }
    public bool SessionComplete { get; set; }

    // Adaptive Engine metadata
    public string? QuestionType { get; set; } = "Theory";
    public string? CodeSnippet { get; set; }
    public string? ExpectedOutput { get; set; }
    public string? Category { get; set; }
    public string? DifficultyLevel { get; set; }
    public int QuestionOrder { get; set; }
    public bool IsPracticalPhase { get; set; }
}

/// <summary>
/// Returns live session status information.
/// </summary>
public class SessionStatusModel
{
    public int SessionId { get; set; }
    public string Status { get; set; } = string.Empty;
    public int QuestionsAsked { get; set; }
    public DateTime StartTime { get; set; }
    public int ElapsedMinutes { get; set; }
}

/// <summary>
/// Result returned from AI audio transcription of a candidate's spoken answer.
/// </summary>
public class TranscribeAudioResultModel
{
    public string Transcript { get; set; } = string.Empty;
    public bool UsedAi { get; set; }
}
