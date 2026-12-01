namespace InterviewPrep.Core.Models;

/// <summary>
/// Detailed evaluation result for a completed session.
/// </summary>
public class EvaluationModel
{
    public int EvaluationId { get; set; }
    public int SessionId { get; set; }
    public string SessionType { get; set; } = string.Empty;
    public int DurationMinutes { get; set; }
    public decimal? TechnicalScore { get; set; }
    public decimal? GrammarScore { get; set; }
    public decimal? CommunicationScore { get; set; }
    public decimal? AnswerStructureScore { get; set; }
    public decimal? PracticalScore { get; set; }
    public decimal? OverallScore { get; set; }
    public List<string> WeakTopics { get; set; } = new();
    public List<string> StrongTopics { get; set; } = new();
    public List<string> RecommendedTopics { get; set; } = new();
    public string SummaryFeedback { get; set; } = string.Empty;
    public List<EnglishLearningTopicModel> EnglishLearningPlan { get; set; } = new();
    public DateTime CreatedAt { get; set; }

    /// <summary>
    /// All questions and candidate answers with feedback for full interview review.
    /// </summary>
    public List<QuestionReviewModel> Questions { get; set; } = new();
}

/// <summary>
/// Personalized English grammar/usage lesson extracted from the candidate's spoken answers.
/// </summary>
public class EnglishLearningTopicModel
{
    public string Topic { get; set; } = string.Empty;
    public string RuleExplanation { get; set; } = string.Empty;
    public string WhenToUse { get; set; } = string.Empty;
    public string? MistakeExample { get; set; }
    public string? CorrectedExample { get; set; }
}

/// <summary>
/// Input item passed to session-level evaluation synthesis.
/// </summary>
public class SessionQuestionEvalInput
{
    public string Question { get; set; } = string.Empty;
    public string Answer { get; set; } = string.Empty;
    public string? IdealAnswer { get; set; }
    public string? ConceptStatus { get; set; }
    public decimal TechnicalScore { get; set; }
    public decimal CommunicationScore { get; set; }
    public List<string> GrammarMistakes { get; set; } = new();
}

/// <summary>
/// Individual question and answer review details.
/// </summary>
public class QuestionReviewModel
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
    public List<string> CoveredConcepts { get; set; } = new();
    public List<string> MissedConcepts { get; set; } = new();
    public List<string> GrammarMistakes { get; set; } = new();
    public string? CorrectedEnglish { get; set; }
    public string? EnglishSuggestion { get; set; }
    public decimal? TechnicalScore { get; set; }
    public decimal? CommunicationScore { get; set; }
}

/// <summary>
/// Summary evaluation item used in history lists.
/// </summary>
public class EvaluationSummaryModel
{
    public int EvaluationId { get; set; }
    public int SessionId { get; set; }
    public string SessionType { get; set; } = string.Empty;
    public decimal? OverallScore { get; set; }
    public DateTime CreatedAt { get; set; }
}
