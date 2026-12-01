-- ============================================================
-- Migration 03: Add PracticeStatuses Filter Column to InterviewSessions
-- Database: InterviewPrepDB
-- Safe/Idempotent script: can be run multiple times in SSMS or sqlcmd.
-- ============================================================

USE InterviewPrepDB;
GO

IF COL_LENGTH('dbo.InterviewSessions', 'PracticeStatuses') IS NULL
    ALTER TABLE dbo.InterviewSessions ADD PracticeStatuses NVARCHAR(200) NULL;
GO

PRINT 'Migration 03 (InterviewSessions.PracticeStatuses) applied successfully.';
GO
