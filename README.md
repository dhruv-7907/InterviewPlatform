# AI-Powered Interview Preparation Platform (.NET 9 + React + Dapper + Gemini)

A personal, voice-driven AI interview coaching platform tailored for Full Stack Developers (.NET + React) aiming for 5–6 LPA+ job offers.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | ASP.NET Core Web API (.NET 9) + C# |
| **Database** | SQL Server (LocalDB / Express) |
| **ORM** | Dapper (Repository Pattern, NO Entity Framework) |
| **Frontend** | React.js (Vite) + Bootstrap 5 + Lucide Icons |
| **Auth** | JWT (Single User, BCrypt Password Hashing) |
| **AI Text Engine** | Gemini Flash 2.0 API (Backend-only, key secured in appsettings.json) |
| **Voice Input** | Browser Web Speech SpeechRecognition API (Free, zero-latency) |
| **Voice Output** | Browser Web Speech SpeechSynthesis API (Free, natural English voices) |
| **Realtime** | ASP.NET Core SignalR (`/hubs/interview`) |
| **HTTP Client** | Axios with automated JWT Bearer interceptor |
| **Logging** | Serilog (Console + Rolling Daily File Logs) |
| **Error Handling** | Global Exception Middleware with standardized JSON format |

---

## 🚀 Quick Start (One-Click Launch)

### Prerequisites:
- [.NET 9 SDK](https://dotnet.microsoft.com/)
- [Node.js (v18+)](https://nodejs.org/)
- SQL Server LocalDB (`sqllocaldb`) or SQL Server Express

### 1. Launch the Application
Double-click `Start-InterviewPlatform.bat` or run:
```powershell
.\Start-InterviewPlatform.ps1
```
This automatically:
1. Starts SQL Server LocalDB (`MSSQLLocalDB`).
2. Starts the ASP.NET Core Web API backend on `http://localhost:5066`.
3. Starts the React Vite frontend on `http://localhost:5173`.
4. Opens your default web browser to the application!

### Default Credentials:
- **Username:** `dhruv`
- **Password:** `Password123!`

---

## 🔑 Gemini Flash 2.0 API Key Configuration

To connect Google's Gemini Flash 2.0 API:
1. Open `backend/InterviewPrep.API/appsettings.json`
2. Update the `Gemini:ApiKey` value:
```json
"Gemini": {
  "ApiKey": "AIzaSyYourActualGeminiApiKeyHere"
}
```
> **Security Note:** The Gemini API key is stored exclusively on the backend server. The React frontend never sees or has access to your key. If an API key is not provided, the platform automatically switches to its high-precision internal interview engine fallback.

---

## 📅 Daily Routine & Interview Rules

- **2 Sessions per Day:**
  - **Morning Practice:** 20 min theory + 5 min practical output questions.
  - **Evening Practice:** 20 min theory + 5 min practical output questions.
- **Strict Interview Rules:**
  - AI asks **one question at a time**.
  - **No hints** provided prior to submitting your answer.
  - **Follow-up questions** triggered whenever answers are incomplete or require deeper probing.
  - **Deduplication:** Questions answered in past sessions are never repeated until the question bank is exhausted.
  - **Difficulty Escalation:** Starts at `Easy` warmup, escalating to `Medium` and `Hard` based on your rolling performance.

---

## 📊 6-Dimension AI Scorecard

After every completed session, the platform evaluates:
1. **Technical Knowledge (/10):** Accuracy of definitions, framework trade-offs, and design patterns.
2. **English Grammar (/10):** Spoken tenses, prepositions, sentence completeness, and syntax.
3. **Communication Clarity (/10):** Delivery, vocabulary, and professional confidence.
4. **Answer Structure (/10):** Adherence to the STAR method (Situation, Task, Action, Result).
5. **Practical Knowledge (/10):** Performance on code snippets and query execution.
6. **Overall Score (/10):** Composite readiness indicator targeting 5–6 LPA+ benchmarks.

---

## 🧪 Automated Integration Tests

Run the full end-to-end integration test suite anytime:
```powershell
powershell -ExecutionPolicy Bypass -File "tests/Test-InterviewPlatform.ps1"
```
Verifies 27 test cases across Authentication, Question Bank CRUD, Interview Engine, AI Evaluation, and Dashboard Analytics.
