-- ============================================================
-- Migration 02: Add Concept Verification & English Coaching Columns
-- Database: InterviewPrepDB
-- Safe/Idempotent script: can be run multiple times in SSMS or sqlcmd.
-- ============================================================

USE InterviewPrepDB;
GO

-- ─── 1. SessionQuestions: Concept check + per-question English coaching ───
IF COL_LENGTH('dbo.SessionQuestions', 'ConceptStatus') IS NULL
    ALTER TABLE dbo.SessionQuestions ADD ConceptStatus NVARCHAR(30) NULL;

IF COL_LENGTH('dbo.SessionQuestions', 'CoveredConcepts') IS NULL
    ALTER TABLE dbo.SessionQuestions ADD CoveredConcepts NVARCHAR(MAX) NULL;

IF COL_LENGTH('dbo.SessionQuestions', 'MissedConcepts') IS NULL
    ALTER TABLE dbo.SessionQuestions ADD MissedConcepts NVARCHAR(MAX) NULL;

IF COL_LENGTH('dbo.SessionQuestions', 'GrammarMistakes') IS NULL
    ALTER TABLE dbo.SessionQuestions ADD GrammarMistakes NVARCHAR(MAX) NULL;

IF COL_LENGTH('dbo.SessionQuestions', 'CorrectedEnglish') IS NULL
    ALTER TABLE dbo.SessionQuestions ADD CorrectedEnglish NVARCHAR(MAX) NULL;

IF COL_LENGTH('dbo.SessionQuestions', 'EnglishSuggestion') IS NULL
    ALTER TABLE dbo.SessionQuestions ADD EnglishSuggestion NVARCHAR(MAX) NULL;
GO

-- ─── 2. Evaluations: Session-level English Learning Plan ──────────────────
IF COL_LENGTH('dbo.Evaluations', 'EnglishLearningPlan') IS NULL
    ALTER TABLE dbo.Evaluations ADD EnglishLearningPlan NVARCHAR(MAX) NULL;
GO

PRINT 'Migration 02 (Concept Verification & English Coaching columns) applied successfully.';
GO
