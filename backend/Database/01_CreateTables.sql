-- ============================================================
-- InterviewPrep Database Setup Script
-- Database: InterviewPrepDB (SQL Server LocalDB / Express)
-- Run this script once to create all tables.
-- ============================================================

USE master;
GO

-- Create the database if it doesn't exist
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'InterviewPrepDB')
BEGIN
    CREATE DATABASE InterviewPrepDB;
    PRINT 'Database InterviewPrepDB created.';
END
GO

USE InterviewPrepDB;
GO

-- ─── 1. Users ─────────────────────────────────────────────────────────────
-- Single-user application; supports future multi-user if needed.
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Users]') AND type = 'U')
BEGIN
    CREATE TABLE Users (
        UserId       INT IDENTITY(1,1) PRIMARY KEY,
        Username     NVARCHAR(100) NOT NULL UNIQUE,
        PasswordHash NVARCHAR(255) NOT NULL,            -- BCrypt hash
        CreatedAt    DATETIME2     NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Table Users created.';
END
GO

-- ─── 2. Questions ─────────────────────────────────────────────────────────
-- The question bank. IsActive = 0 means soft-deleted.
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Questions]') AND type = 'U')
BEGIN
    CREATE TABLE Questions (
        QuestionId       INT IDENTITY(1,1) PRIMARY KEY,
        QuestionText     NVARCHAR(MAX) NOT NULL,
        Category         NVARCHAR(50)  NOT NULL,            -- e.g. CSharp, ReactJS, JWT
        DifficultyLevel  NVARCHAR(20)  NOT NULL,            -- Easy | Medium | Hard
        PracticeStatus   NVARCHAR(30)  NOT NULL DEFAULT 'NotPracticed',
        QuestionType     NVARCHAR(20)  NOT NULL DEFAULT 'Theory', -- Theory | Practical
        CodeSnippet      NVARCHAR(MAX) NULL,
        ExpectedOutput   NVARCHAR(MAX) NULL,
        IdealAnswer      NVARCHAR(MAX) NULL,
        Tags             NVARCHAR(255) NULL,
        IsActive         BIT           NOT NULL DEFAULT 1,
        CreatedAt        DATETIME2     NOT NULL DEFAULT GETDATE(),
        UpdatedAt        DATETIME2     NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Table Questions created.';
END
GO

-- ─── 3. InterviewSessions ─────────────────────────────────────────────────
-- One session = one Morning or Evening practice block.
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[InterviewSessions]') AND type = 'U')
BEGIN
    CREATE TABLE InterviewSessions (
        SessionId       INT IDENTITY(1,1) PRIMARY KEY,
        UserId          INT           NOT NULL FOREIGN KEY REFERENCES Users(UserId),
        SessionType      NVARCHAR(20)  NOT NULL,             -- Morning | Evening
        Category         NVARCHAR(50)  NULL,                 -- Optional focus category
        PracticeStatuses NVARCHAR(200) NULL,                 -- Optional comma-separated status filter
        StartTime        DATETIME2     NOT NULL,
        EndTime         DATETIME2     NULL,
        DurationMinutes INT           NULL,
        Status          NVARCHAR(20)  NOT NULL DEFAULT 'InProgress', -- InProgress | Completed | Abandoned
        CreatedAt       DATETIME2     NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Table InterviewSessions created.';
END
GO

-- ─── 4. SessionQuestions ──────────────────────────────────────────────────
-- Tracks each question asked within a session, with the user's answer and AI feedback.
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[SessionQuestions]') AND type = 'U')
BEGIN
    CREATE TABLE SessionQuestions (
        SessionQuestionId  INT IDENTITY(1,1) PRIMARY KEY,
        SessionId          INT            NOT NULL FOREIGN KEY REFERENCES InterviewSessions(SessionId),
        QuestionId         INT            NOT NULL FOREIGN KEY REFERENCES Questions(QuestionId),
        QuestionOrder      INT            NOT NULL,
        IsFollowUp         BIT            NOT NULL DEFAULT 0,
        FollowUpText       NVARCHAR(MAX)  NULL,             -- If this was a follow-up, the follow-up text
        UserAnswer         NVARCHAR(MAX)  NULL,
        AIFeedback         NVARCHAR(MAX)  NULL,
        ConceptStatus      NVARCHAR(30)   NULL,             -- Correct | Partial | Incorrect
        CoveredConcepts    NVARCHAR(MAX)  NULL,             -- JSON array of covered key points
        MissedConcepts     NVARCHAR(MAX)  NULL,             -- JSON array of missed key points
        GrammarMistakes    NVARCHAR(MAX)  NULL,             -- JSON array of grammar mistakes
        CorrectedEnglish   NVARCHAR(MAX)  NULL,             -- Fluent polished answer
        EnglishSuggestion  NVARCHAR(MAX)  NULL,             -- Specific grammar coaching tip
        TechnicalScore     DECIMAL(4,2)   NULL,             -- 0.00 to 10.00
        CommunicationScore DECIMAL(4,2)   NULL,
        AskedAt            DATETIME2      NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Table SessionQuestions created.';
END
GO

-- ─── 5. Evaluations ───────────────────────────────────────────────────────
-- End-of-session AI-generated score breakdown.
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Evaluations]') AND type = 'U')
BEGIN
    CREATE TABLE Evaluations (
        EvaluationId          INT IDENTITY(1,1) PRIMARY KEY,
        SessionId             INT           NOT NULL FOREIGN KEY REFERENCES InterviewSessions(SessionId),
        TechnicalScore        DECIMAL(4,2)  NULL,
        GrammarScore          DECIMAL(4,2)  NULL,
        CommunicationScore    DECIMAL(4,2)  NULL,
        AnswerStructureScore  DECIMAL(4,2)  NULL,
        PracticalScore        DECIMAL(4,2)  NULL,
        OverallScore          DECIMAL(4,2)  NULL,
        WeakTopics            NVARCHAR(MAX) NULL,            -- Comma-separated
        StrongTopics          NVARCHAR(MAX) NULL,
        RecommendedTopics     NVARCHAR(MAX) NULL,
        SummaryFeedback       NVARCHAR(MAX) NULL,
        EnglishLearningPlan   NVARCHAR(MAX) NULL,            -- JSON array of personalized English rules to learn
        CreatedAt             DATETIME2     NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Table Evaluations created.';
END
GO

-- ─── 6. PerformanceHistory ────────────────────────────────────────────────
-- Daily aggregate record for dashboard charts and trend tracking.
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[PerformanceHistory]') AND type = 'U')
BEGIN
    CREATE TABLE PerformanceHistory (
        HistoryId              INT IDENTITY(1,1) PRIMARY KEY,
        UserId                 INT          NOT NULL FOREIGN KEY REFERENCES Users(UserId),
        RecordDate             DATE         NOT NULL,
        SessionsCompleted      INT          NOT NULL DEFAULT 0,
        AvgTechnicalScore      DECIMAL(4,2) NULL,
        AvgCommunicationScore  DECIMAL(4,2) NULL,
        AvgOverallScore        DECIMAL(4,2) NULL,
        TotalQuestionsAnswered INT          NOT NULL DEFAULT 0,
        CONSTRAINT UQ_PerformanceHistory_User_Date UNIQUE (UserId, RecordDate)
    );
    PRINT 'Table PerformanceHistory created.';
END
GO

-- ─── Indexes for performance ──────────────────────────────────────────────
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Questions_Category_Difficulty')
    CREATE INDEX IX_Questions_Category_Difficulty ON Questions (Category, DifficultyLevel, IsActive);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Questions_PracticeStatus')
    CREATE INDEX IX_Questions_PracticeStatus ON Questions (PracticeStatus, IsActive);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Sessions_UserId')
    CREATE INDEX IX_Sessions_UserId ON InterviewSessions (UserId, StartTime DESC);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_SessionQuestions_SessionId')
    CREATE INDEX IX_SessionQuestions_SessionId ON SessionQuestions (SessionId, QuestionOrder);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Evaluations_SessionId')
    CREATE INDEX IX_Evaluations_SessionId ON Evaluations (SessionId);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_PerfHistory_UserId_Date')
    CREATE INDEX IX_PerfHistory_UserId_Date ON PerformanceHistory (UserId, RecordDate DESC);
GO

-- ─── Sample Question Bank Seed Data ──────────────────────────────────────
-- 20 starter questions across key categories to test the interview engine.
IF NOT EXISTS (SELECT TOP 1 1 FROM Questions)
BEGIN
    INSERT INTO Questions (QuestionText, Category, DifficultyLevel, QuestionType, IdealAnswer, Tags) VALUES
    -- C# / OOPs
    ('What is the difference between abstract class and interface in C#?',
     'CSharp', 'Easy', 'Theory',
     'Abstract class can have implementation; interface only has contracts (pre-C#8). Abstract class supports single inheritance, interface supports multiple.',
     'OOPs,Inheritance,CSharp'),

    ('Explain the 4 pillars of OOP with real-world examples.',
     'OOPs', 'Easy', 'Theory',
     'Encapsulation, Inheritance, Polymorphism, Abstraction. Example: Car class encapsulates engine details.',
     'OOPs,Basics'),

    ('What is dependency injection and why is it used?',
     'ASPNETCore', 'Easy', 'Theory',
     'DI is a design pattern where dependencies are provided externally rather than created inside the class. Improves testability and loose coupling.',
     'DI,SOLID,ASPNETCore'),

    ('What is the difference between value types and reference types in C#?',
     'CSharp', 'Easy', 'Theory',
     'Value types (int, struct) stored on stack, copied on assignment. Reference types (class, string) stored on heap, reference is copied.',
     'CSharp,Memory'),

    -- ASP.NET Core / Web API
    ('What are middleware components in ASP.NET Core?',
     'ASPNETCore', 'Easy', 'Theory',
     'Middleware is software assembled into the request pipeline to handle requests and responses. Each component can pass to next or short-circuit.',
     'Middleware,Pipeline,ASPNETCore'),

    ('Explain the difference between PUT and PATCH HTTP methods.',
     'WebAPI', 'Easy', 'Theory',
     'PUT replaces the entire resource. PATCH partially updates a resource. PATCH is more efficient for partial updates.',
     'HTTP,REST,WebAPI'),

    ('What is the purpose of [FromBody], [FromQuery], [FromRoute] in ASP.NET Core?',
     'WebAPI', 'Medium', 'Theory',
     'Model binding attributes that tell ASP.NET Core where to read parameter values from: request body, query string, or route data.',
     'ModelBinding,WebAPI'),

    ('How does JWT authentication work in ASP.NET Core?',
     'JWT', 'Medium', 'Theory',
     'Client sends credentials, server returns signed JWT. Client includes JWT in Authorization: Bearer header. Server validates signature on each request.',
     'JWT,Authentication,Security'),

    -- SQL Server
    ('What is the difference between INNER JOIN and LEFT JOIN?',
     'SQLServer', 'Easy', 'Theory',
     'INNER JOIN returns only matching rows. LEFT JOIN returns all rows from left table plus matching from right (NULL if no match).',
     'SQL,Joins'),

    ('Explain clustered vs non-clustered index.',
     'SQLServer', 'Medium', 'Theory',
     'Clustered index physically sorts data rows — one per table. Non-clustered is a separate structure pointing to data rows — multiple allowed.',
     'Indexes,Performance,SQL'),

    ('What is a stored procedure and what are its advantages?',
     'SQLServer', 'Easy', 'Theory',
     'Pre-compiled SQL code stored in DB. Advantages: performance (cached execution plan), security (no SQL injection), reusability.',
     'StoredProcedure,SQL'),

    ('Write a SQL query to find employees with salary greater than average salary.',
     'SQLServer', 'Medium', 'Practical',
     'SELECT * FROM Employees WHERE Salary > (SELECT AVG(Salary) FROM Employees)',
     'SQL,Subquery'),

    -- LINQ
    ('What is the difference between IEnumerable and IQueryable in LINQ?',
     'LINQ', 'Medium', 'Theory',
     'IEnumerable executes in memory (LINQ to Objects). IQueryable translates to SQL and executes on database (LINQ to EF). Use IQueryable for DB queries for performance.',
     'LINQ,EF,Performance'),

    ('Explain deferred execution in LINQ with an example.',
     'LINQ', 'Medium', 'Theory',
     'Query is not executed until iterated. var q = list.Where(x => x > 5); — no execution. foreach(var i in q) — executes here.',
     'LINQ,DeferredExecution'),

    -- React / JS
    ('What is the difference between props and state in React?',
     'ReactJS', 'Easy', 'Theory',
     'Props are immutable data passed from parent to child. State is mutable data managed within a component. State changes trigger re-renders.',
     'React,Props,State'),

    ('Explain the React useEffect hook with an example use case.',
     'ReactJS', 'Medium', 'Theory',
     'useEffect runs side effects after render. Use case: API call on mount — useEffect(() => { fetchData(); }, []). Empty array = run once.',
     'React,Hooks,useEffect'),

    ('What is the difference between == and === in JavaScript?',
     'JavaScript', 'Easy', 'Theory',
     '== checks value equality with type coercion (1 == "1" is true). === checks value AND type (1 === "1" is false). Always prefer ===.',
     'JavaScript,Basics'),

    ('What is event bubbling in JavaScript?',
     'JavaScript', 'Easy', 'Theory',
     'When an event fires on a child element, it propagates up through its parent elements. Use event.stopPropagation() to prevent bubbling.',
     'JavaScript,Events,DOM'),

    -- Authentication / Security
    ('What is the difference between authentication and authorization?',
     'Authentication', 'Easy', 'Theory',
     'Authentication verifies WHO you are (identity). Authorization determines WHAT you can do (permissions). Auth then Authz.',
     'Security,Auth'),

    -- HR/Communication
    ('Tell me about a challenging bug you fixed and how you approached it.',
     'HRCommunication', 'Easy', 'Theory',
     'Structure: Situation, Task, Action, Result (STAR method). Mention: debugging process, tools used, what you learned.',
     'HR,STAR,Communication');

    PRINT '20 seed questions inserted into Questions table.';
END
GO

PRINT '=== InterviewPrepDB setup complete ===';
GO
