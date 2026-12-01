using System.Security.Claims;
using InterviewPrep.Core.Entities;
using InterviewPrep.Core.Interfaces.Repositories;
using InterviewPrep.Core.Interfaces.Services;
using InterviewPrep.Core.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InterviewPrep.API.Controllers;

/// <summary>
/// Manages the question bank (CRUD, filters, status updates, CSV/PDF import).
/// All endpoints require a valid JWT token.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class QuestionsController : ControllerBase
{
    private readonly IQuestionRepository _questionRepo;
    private readonly IPdfParserService _pdfParserService;
    private readonly ILogger<QuestionsController> _logger;

    public QuestionsController(
        IQuestionRepository questionRepo,
        IPdfParserService pdfParserService,
        ILogger<QuestionsController> logger)
    {
        _questionRepo = questionRepo;
        _pdfParserService = pdfParserService;
        _logger = logger;
    }

    /// <summary>
    /// GET /api/questions?category=&difficulty=&status=&type=&page=&pageSize=
    /// Returns paginated, filtered list of questions.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] QuestionFilterModel filter)
    {
        var questions = await _questionRepo.GetAllAsync(filter);
        return Ok(new { success = true, data = questions });
    }

    /// <summary>
    /// GET /api/questions/{id} — returns a single question by ID.
    /// </summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var question = await _questionRepo.GetByIdAsync(id);
        if (question == null)
            return NotFound(new { success = false, message = $"Question {id} not found." });

        return Ok(new { success = true, data = question });
    }

    /// <summary>
    /// POST /api/questions — adds a new question to the bank.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] QuestionModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var question = new Question
        {
            QuestionText    = model.QuestionText,
            Category        = model.Category,
            DifficultyLevel = model.DifficultyLevel,
            PracticeStatus  = model.PracticeStatus,
            QuestionType    = model.QuestionType,
            CodeSnippet     = model.CodeSnippet,
            ExpectedOutput  = model.ExpectedOutput,
            IdealAnswer     = model.IdealAnswer,
            Tags            = model.Tags
        };

        var id = await _questionRepo.CreateAsync(question);
        question.QuestionId = id;

        _logger.LogInformation("Question created: ID {QuestionId}", id);
        return CreatedAtAction(nameof(GetById), new { id }, new { success = true, data = question });
    }

    /// <summary>
    /// PUT /api/questions/{id} — updates an existing question.
    /// </summary>
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] QuestionModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var existing = await _questionRepo.GetByIdAsync(id);
        if (existing == null)
            return NotFound(new { success = false, message = $"Question {id} not found." });

        existing.QuestionText    = model.QuestionText;
        existing.Category        = model.Category;
        existing.DifficultyLevel = model.DifficultyLevel;
        existing.PracticeStatus  = model.PracticeStatus;
        existing.QuestionType    = model.QuestionType;
        existing.CodeSnippet     = model.CodeSnippet;
        existing.ExpectedOutput  = model.ExpectedOutput;
        existing.IdealAnswer     = model.IdealAnswer;
        existing.Tags            = model.Tags;

        await _questionRepo.UpdateAsync(existing);
        return Ok(new { success = true, message = "Question updated successfully." });
    }

    /// <summary>
    /// DELETE /api/questions/{id} — soft-deletes a question (IsActive = 0).
    /// </summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var success = await _questionRepo.DeleteAsync(id);
        if (!success)
            return NotFound(new { success = false, message = $"Question {id} not found." });

        _logger.LogInformation("Question soft-deleted: ID {QuestionId}", id);
        return Ok(new { success = true, message = "Question deleted." });
    }

    /// <summary>
    /// PATCH /api/questions/{id}/status — updates only the PracticeStatus field.
    /// Body: { "status": "Practiced" }
    /// </summary>
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Status))
            return BadRequest(new { success = false, message = "Status value is required." });

        var success = await _questionRepo.UpdateStatusAsync(id, request.Status);
        if (!success)
            return NotFound(new { success = false, message = $"Question {id} not found." });

        return Ok(new { success = true, message = $"Status updated to '{request.Status}'." });
    }

    /// <summary>
    /// POST /api/questions/import — bulk import from CSV file.
    /// Expected CSV columns: QuestionText,Category,DifficultyLevel,QuestionType,Tags,IdealAnswer
    /// </summary>
    [HttpPost("import")]
    public async Task<IActionResult> ImportCsv(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { success = false, message = "Please upload a valid CSV file." });

        if (!file.FileName.EndsWith(".csv", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { success = false, message = "Only CSV files are accepted." });

        var questions = new List<Question>();
        using var reader = new StreamReader(file.OpenReadStream());

        // Skip header row
        var header = await reader.ReadLineAsync();
        if (header == null)
            return BadRequest(new { success = false, message = "CSV file is empty." });

        string? line;
        int lineNumber = 1;
        while ((line = await reader.ReadLineAsync()) != null)
        {
            lineNumber++;
            if (string.IsNullOrWhiteSpace(line)) continue;

            var cols = ParseCsvLine(line);
            if (cols.Count < 3)
            {
                _logger.LogWarning("Skipping CSV line {LineNumber}: insufficient columns.", lineNumber);
                continue;
            }

            questions.Add(new Question
            {
                QuestionText    = cols[0].Trim(),
                Category        = cols[1].Trim(),
                DifficultyLevel = cols.Count > 2 ? cols[2].Trim() : "Medium",
                QuestionType    = cols.Count > 3 && !string.IsNullOrWhiteSpace(cols[3]) ? cols[3].Trim() : "Theory",
                Tags            = cols.Count > 4 ? cols[4].Trim() : null,
                IdealAnswer     = cols.Count > 5 ? cols[5].Trim() : null,
                PracticeStatus  = "NotPracticed"
            });
        }

        if (!questions.Any())
            return BadRequest(new { success = false, message = "No valid rows found in the CSV." });

        var count = await _questionRepo.BulkInsertAsync(questions);
        _logger.LogInformation("CSV import: {Count} questions inserted.", count);

        return Ok(new { success = true, message = $"{count} questions imported successfully." });
    }

    /// <summary>
    /// POST /api/questions/upload-pdf — extracts Q&amp;A pairs from uploaded PDF and saves to Question Bank.
    /// </summary>
    [HttpPost("upload-pdf")]
    public async Task<IActionResult> UploadPdf(
        IFormFile file,
        [FromForm] string? defaultCategory = null,
        [FromForm] string? defaultStatus = "InterviewMaPuchay")
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { success = false, message = "Please upload a valid PDF file." });

        if (!file.FileName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { success = false, message = "Only PDF files (.pdf) are accepted." });

        try
        {
            using var stream = file.OpenReadStream();
            var parsedQuestions = await _pdfParserService.ParsePdfAsync(stream, defaultCategory, defaultStatus);

            if (!parsedQuestions.Any())
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Could not extract any questions or answers from this PDF. Please verify the document text."
                });
            }

            var entities = parsedQuestions.Select(m => new Question
            {
                QuestionText    = m.QuestionText,
                Category        = m.Category,
                DifficultyLevel = string.IsNullOrWhiteSpace(m.DifficultyLevel) ? "Medium" : m.DifficultyLevel,
                PracticeStatus  = string.IsNullOrWhiteSpace(m.PracticeStatus) ? "InterviewMaPuchay" : m.PracticeStatus,
                QuestionType    = string.IsNullOrWhiteSpace(m.QuestionType) ? "Theory" : m.QuestionType,
                CodeSnippet     = m.CodeSnippet,
                ExpectedOutput  = m.ExpectedOutput,
                IdealAnswer     = m.IdealAnswer,
                Tags            = string.IsNullOrWhiteSpace(m.Tags) ? "PDFImport" : $"{m.Tags},PDFImport"
            }).ToList();

            var count = await _questionRepo.BulkInsertAsync(entities);
            _logger.LogInformation("PDF Import: {Count} questions successfully extracted and saved.", count);

            return Ok(new
            {
                success = true,
                count,
                message = $"Successfully extracted and added {count} questions & answers from '{file.FileName}'!",
                data = parsedQuestions
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing PDF upload: {FileName}", file.FileName);
            return StatusCode(500, new
            {
                success = false,
                message = $"Failed to process PDF: {ex.Message}"
            });
        }
    }

    private static List<string> ParseCsvLine(string line)
    {
        var result = new List<string>();
        bool inQuotes = false;
        var current = new System.Text.StringBuilder();

        for (int i = 0; i < line.Length; i++)
        {
            char c = line[i];
            if (c == '"')
            {
                if (inQuotes && i + 1 < line.Length && line[i + 1] == '"')
                {
                    current.Append('"');
                    i++;
                }
                else
                {
                    inQuotes = !inQuotes;
                }
            }
            else if (c == ',' && !inQuotes)
            {
                result.Add(current.ToString());
                current.Clear();
            }
            else
            {
                current.Append(c);
            }
        }
        result.Add(current.ToString());
        return result;
    }
}

/// <summary>Helper record for PATCH /status request body.</summary>
public record UpdateStatusRequest(string Status);
