using InterviewPrep.Core.Models;

namespace InterviewPrep.Core.Interfaces.Services;

/// <summary>
/// Service contract for extracting Questions & Ideal Answers from uploaded PDF files.
/// </summary>
public interface IPdfParserService
{
    /// <summary>
    /// Parses a PDF stream and extracts structured Question & Answer pairs.
    /// </summary>
    Task<List<QuestionModel>> ParsePdfAsync(
        Stream pdfStream,
        string? defaultCategory = null,
        string? defaultStatus = "InterviewMaPuchay");
}
