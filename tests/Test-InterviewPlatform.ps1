param(
    [string]$BaseUrl = "http://localhost:5066"
)

$passed = 0
$failed = 0

function Assert-Condition($condition, $testName) {
    if ($condition) {
        Write-Host " [PASS] $testName" -ForegroundColor Green
        $script:passed++
    } else {
        Write-Host " [FAIL] $testName" -ForegroundColor Red
        $script:failed++
    }
}

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "  INTERVIEW PREPARATION PLATFORM - PHASE 7 TEST SUITE" -ForegroundColor Cyan
Write-Host "========================================================`n" -ForegroundColor Cyan

# --- TEST 1: Auth Validation ---
Write-Host "--- TEST GROUP 1: AUTHENTICATION & SECURITY ---" -ForegroundColor Yellow

# Bad login
$badStatus = 0
$badLoginBody = @{ username = "dhruv"; password = "WrongPassword!" } | ConvertTo-Json
try {
    $badLogin = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -Body $badLoginBody -ContentType "application/json"
} catch {
    $badStatus = [int]$_.Exception.Response.StatusCode
}
Assert-Condition ($badStatus -eq 401) "Login with invalid password returns 401 Unauthorized"

# Valid login
$validLoginBody = @{ username = "dhruv"; password = "Password123!" } | ConvertTo-Json
$loginRes = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -Body $validLoginBody -ContentType "application/json"
$token = $loginRes.data.token
Assert-Condition ($token -ne $null -and $token.Length -gt 20) "Login with valid credentials returns valid JWT token"

$headers = @{ Authorization = "Bearer $token" }

# Unauthorized access without token
$unauthStatus = 0
try {
    $unauthReq = Invoke-RestMethod -Uri "$BaseUrl/api/questions" -Method Get
} catch {
    $unauthStatus = [int]$_.Exception.Response.StatusCode
}
Assert-Condition ($unauthStatus -eq 401) "Protected endpoint without JWT returns 401 Unauthorized"

# --- TEST GROUP 2: QUESTION BANK CRUD & FILTERS ---
Write-Host "`n--- TEST GROUP 2: QUESTION BANK CRUD & FILTERS ---" -ForegroundColor Yellow

# Create Question
$newQ = @{
    questionText = "Explain the difference between optimistic concurrency and pessimistic concurrency."
    category = "SQLServer"
    difficultyLevel = "Medium"
    practiceStatus = "NotPracticed"
    questionType = "Theory"
    idealAnswer = "Optimistic assumes no conflicts and checks on commit (rowversion). Pessimistic locks rows ahead of time."
    tags = "SQL,Concurrency,Transactions"
} | ConvertTo-Json

$created = Invoke-RestMethod -Uri "$BaseUrl/api/questions" -Method Post -Body $newQ -ContentType "application/json" -Headers $headers
$qId = $created.data.questionId
Assert-Condition ($qId -gt 0) "POST /api/questions creates question and returns ID ($qId)"

# Get By ID
$fetched = Invoke-RestMethod -Uri "$BaseUrl/api/questions/$qId" -Method Get -Headers $headers
Assert-Condition ($fetched.data.questionId -eq $qId) "GET /api/questions/$qId retrieves question correctly"

# Update Question
$updateQ = @{
    questionText = "Explain optimistic vs pessimistic concurrency with SQL Server isolation levels."
    category = "SQLServer"
    difficultyLevel = "Hard"
    practiceStatus = "InProgress"
    questionType = "Theory"
    idealAnswer = "Updated ideal answer."
    tags = "SQL,Concurrency,Transactions,IsolationLevels"
} | ConvertTo-Json
$updated = Invoke-RestMethod -Uri "$BaseUrl/api/questions/$qId" -Method Put -Body $updateQ -ContentType "application/json" -Headers $headers
Assert-Condition ($updated.success -eq $true) "PUT /api/questions/$qId updates question details"

# Patch Status
$patchBody = @{ status = "NeedsRevision" } | ConvertTo-Json
$patched = Invoke-RestMethod -Uri "$BaseUrl/api/questions/$qId/status" -Method Patch -Body $patchBody -ContentType "application/json" -Headers $headers
Assert-Condition ($patched.success -eq $true) "PATCH /api/questions/$qId/status updates status to 'NeedsRevision'"

# Filter & Search
$searchRes = Invoke-RestMethod -Uri "$BaseUrl/api/questions?search=concurrency" -Method Get -Headers $headers
Assert-Condition ($searchRes.data.Count -gt 0) "GET /api/questions?search=concurrency filters correctly by keyword"

# Soft Delete
$deleted = Invoke-RestMethod -Uri "$BaseUrl/api/questions/$qId" -Method Delete -Headers $headers
Assert-Condition ($deleted.success -eq $true) "DELETE /api/questions/$qId soft deletes question"

$delStatus = 0
try {
    $getAfterDel = Invoke-RestMethod -Uri "$BaseUrl/api/questions/$qId" -Method Get -Headers $headers
} catch {
    $delStatus = [int]$_.Exception.Response.StatusCode
}
Assert-Condition ($delStatus -eq 404) "GET /api/questions on deleted question returns 404 Not Found"

# --- TEST GROUP 3: INTERVIEW ENGINE (RULES, DEDUPLICATION, FOLLOW-UP) ---
Write-Host "`n--- TEST GROUP 3: INTERVIEW ENGINE & ADAPTIVE RULES ---" -ForegroundColor Yellow

# Start Session
$startBody = @{ sessionType = "Morning"; category = "CSharp" } | ConvertTo-Json
$startRes = Invoke-RestMethod -Uri "$BaseUrl/api/interview/start" -Method Post -Body $startBody -ContentType "application/json" -Headers $headers
$sId = $startRes.data.sessionId
$sqId = $startRes.data.sessionQuestionId
Assert-Condition ($sId -gt 0 -and $sqId -gt 0) "POST /api/interview/start starts session ID $sId"
Assert-Condition ($startRes.data.difficultyLevel -eq "Easy") "Initial warmup question difficulty is 'Easy'"

# Incomplete answer triggers follow-up
$shortAns = @{ sessionQuestionId = $sqId; userAnswer = "Used for memory." } | ConvertTo-Json
$ans1 = Invoke-RestMethod -Uri "$BaseUrl/api/interview/$sId/answer" -Method Post -Body $shortAns -ContentType "application/json" -Headers $headers
Assert-Condition ($ans1.data.isFollowUp -eq $true) "Incomplete short answer (< 8 words) triggers follow-up question"
Assert-Condition ($ans1.data.grammarMistakes.Count -gt 0) "Incomplete answer generates grammar/structural feedback"

# Complete answer escalates difficulty
$followUpSqId = $ans1.data.nextSessionQuestionId
$fullAns = @{
    sessionQuestionId = $followUpSqId
    userAnswer = "In our microservices architecture, value types such as structs were utilized for lightweight immutable coordinates to reduce garbage collection pressure on high-throughput endpoints, while reference types handled complex domain aggregates on the managed heap."
} | ConvertTo-Json
$ans2 = Invoke-RestMethod -Uri "$BaseUrl/api/interview/$sId/answer" -Method Post -Body $fullAns -ContentType "application/json" -Headers $headers
Assert-Condition ($ans2.data.technicalScore -ge 7.5) "Structured production response receives high technical score ($($ans2.data.technicalScore)/10)"
Assert-Condition ($ans2.data.isFollowUp -eq $false) "Comprehensive answer advances to next full question"

# --- TEST GROUP 4: AI EVALUATION (6-DIMENSION SCORES & REVIEW) ---
Write-Host "`n--- TEST GROUP 4: AI EVALUATION (6 SCORES & Q&A REVIEW) ---" -ForegroundColor Yellow

$endRes = Invoke-RestMethod -Uri "$BaseUrl/api/interview/$sId/end" -Method Post -Headers $headers
Assert-Condition ($endRes.data.overallScore -ne $null) "EndSession computes OverallScore ($($endRes.data.overallScore)/10)"
Assert-Condition ($endRes.data.technicalScore -ne $null) "EndSession computes TechnicalScore ($($endRes.data.technicalScore)/10)"
Assert-Condition ($endRes.data.grammarScore -ne $null) "EndSession computes GrammarScore ($($endRes.data.grammarScore)/10)"
Assert-Condition ($endRes.data.communicationScore -ne $null) "EndSession computes CommunicationScore ($($endRes.data.communicationScore)/10)"
Assert-Condition ($endRes.data.answerStructureScore -ne $null) "EndSession computes AnswerStructureScore ($($endRes.data.answerStructureScore)/10)"
Assert-Condition ($endRes.data.practicalScore -ne $null) "EndSession computes PracticalScore ($($endRes.data.practicalScore)/10)"

# Full Evaluation Review
$report = Invoke-RestMethod -Uri "$BaseUrl/api/evaluation/$sId" -Method Get -Headers $headers
Assert-Condition ($report.data.questions.Count -ge 2) "GET /api/evaluation/$sId includes all Q&A pairs for interview review"

# --- TEST GROUP 5: PERFORMANCE DASHBOARD & METRICS ---
Write-Host "`n--- TEST GROUP 5: PERFORMANCE DASHBOARD & METRICS ---" -ForegroundColor Yellow

$dashSum = Invoke-RestMethod -Uri "$BaseUrl/api/dashboard/summary" -Method Get -Headers $headers
Assert-Condition ($dashSum.data.totalSessions -gt 0) "Dashboard summary reports total completed sessions ($($dashSum.data.totalSessions))"
Assert-Condition ($dashSum.data.readinessPercentage -ge 50) "Dashboard summary computes 5–6 LPA Readiness ($($dashSum.data.readinessPercentage)%)"

$dashWeek = Invoke-RestMethod -Uri "$BaseUrl/api/dashboard/weekly" -Method Get -Headers $headers
Assert-Condition ($dashWeek.data.Count -eq 7) "Dashboard weekly reports 7-day chronological progression"

$dashTopics = Invoke-RestMethod -Uri "$BaseUrl/api/dashboard/progress" -Method Get -Headers $headers
Assert-Condition ($dashTopics.data.Count -ge 5) "Dashboard progress returns full technology mastery matrix"

# --- FINAL SUMMARY ---
$resColor = if ($failed -eq 0) { "Green" } else { "Red" }
Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "  TEST RESULTS: $passed PASSED, $failed FAILED" -ForegroundColor $resColor
Write-Host "========================================================`n" -ForegroundColor Cyan

if ($failed -gt 0) {
    exit 1
} else {
    exit 0
}
