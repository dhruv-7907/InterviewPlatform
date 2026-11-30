using System.ComponentModel.DataAnnotations;

namespace InterviewPrep.Core.Models;

/// <summary>
/// Model for creating or updating a question in the question bank.
/// </summary>
public class QuestionModel
{
    [Required(ErrorMessage = "Question text is required.")]
    public string QuestionText { get; set; } = string.Empty;

    [Required(ErrorMessage = "Category is required.")]
    public string Category { get; set; } = string.Empty;

    [Required(ErrorMessage = "Difficulty level is required.")]
    public string DifficultyLevel { get; set; } = string.Empty;

    public string PracticeStatus { get; set; } = "NotPracticed";

    public string QuestionType { get; set; } = "Theory";

    public string? CodeSnippet { get; set; }
    public string? ExpectedOutput { get; set; }
    public string? IdealAnswer { get; set; }
    public string? Tags { get; set; }
}

/// <summary>
/// Filter parameters for querying the question bank.
/// </summary>
public class QuestionFilterModel
{
    public string? Search { get; set; }
    public string? Category { get; set; }
    public string? DifficultyLevel { get; set; }
    public string? PracticeStatus { get; set; }
    public string? QuestionType { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}
