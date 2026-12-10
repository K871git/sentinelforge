# SentinelForge — AI / LLM Integration Guide
**Engine:** Ollama (local) + Python (future)  
**Model:** llama3.2 (default, swappable)  
**Pattern:** Laravel → Queue → OllamaService → AI → DB → Client polls

---

## Why AI in SentinelForge?

Security analysts deal with hundreds of events daily. Reading every log manually is impossible.

AI solves this:
- Analyze a suspicious event in seconds
- Summarize an incident into plain English
- Suggest severity and next steps
- Explain a CVE and how to fix it

**Why local AI (Ollama) instead of OpenAI/cloud?**

| Reason | Explanation |
|---|---|
| Privacy | Security data never leaves your machine |
| Cost | Free — no API tokens, no billing |
| Control | You pick the model, you own the output |
| Offline | Works without internet |
| Learning | You understand what's running underneath |

---

## Architecture — Where AI Lives

```
React Frontend
      ↓
POST /api/ai-analyses          ← Laravel API (auth:sanctum)
      ↓
AiAnalysisController
      ↓
AiAnalysisService::create()    ← saves to DB, dispatches job
      ↓
jobs table (queue)
      ↓
php artisan queue:work          ← background worker
      ↓
RunAiAnalysis Job
      ↓
OllamaService::analyze()       ← HTTP POST to Ollama
      ↓
http://localhost:11434/api/generate
      ↓
Ollama (local LLM)
      ↓
Result saved to ai_analyses table
      ↓
Client polls GET /api/ai-analyses/{id}
```

**Why queue instead of direct call?**  
AI takes 5–120 seconds. If you call it inside the HTTP request, the user waits that long.  
Queue dispatches the work and returns 201 immediately. User polls for the result.

---

## Security — Every Layer

### 1. Authentication (Sanctum)
All AI endpoints are behind `auth:sanctum`. No auth = 401. No exceptions.

```php
// routes/api.php
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/ai-analyses',      [AiAnalysisController::class, 'index']);
    Route::post('/ai-analyses',     [AiAnalysisController::class, 'store']);
    Route::get('/ai-analyses/{id}', [AiAnalysisController::class, 'show']);
});
```

**Why:** AI analysis is expensive and sensitive. Only authenticated users can trigger it.

---

### 2. Input Validation (AiAnalysisRequest)
Validate before it ever reaches the service or AI.

```php
public function rules(): array
{
    return [
        'analysis_type'     => ['required', 'string', 'max:100'],
        'input'             => ['required', 'array'],
        'input.prompt'      => ['required', 'string', 'min:10'],
        'security_event_id' => ['nullable', 'integer', 'exists:security_events,id'],
        'incident_id'       => ['nullable', 'integer', 'exists:incidents,id'],
    ];
}
```

**Why min:10 on prompt?**  
Prevents empty or trivial prompts being sent to Ollama. Saves compute.

**Why exists: validation on IDs?**  
Prevents referencing events/incidents that don't exist — data integrity.

---

### 3. Ownership Check — Users See Only Their Analyses

```php
// AiAnalysisService
public function index(int $userId): LengthAwarePaginator
{
    return AiAnalysis::where('user_id', $userId)->latest()->paginate(15);
}

public function show(int $id, int $userId): ?AiAnalysis
{
    return AiAnalysis::where('id', $id)->where('user_id', $userId)->first();
}
```

**Why:** User A cannot see User B's analyses. This is IDOR prevention.  
Always scope queries to the authenticated user's ID.

---

### 4. Rate Limiting (Add This)
AI analysis is expensive. Without rate limiting, one user can flood the queue.

Add to `AppServiceProvider::boot()`:

```php
RateLimiter::for('ai-analysis', function (Request $request) {
    return Limit::perMinute(5)->by($request->user()?->id);
});
```

Apply to route:

```php
Route::post('/ai-analyses', [AiAnalysisController::class, 'store'])
    ->middleware('throttle:ai-analysis');
```

**Why 5/min?**  
Each analysis hits Ollama and can take 30+ seconds. 5 per minute per user is generous but safe.

---

### 5. Output — Never Trust AI Response Blindly

Always store raw AI output as JSON. Never execute it. Never render it without escaping.

```php
// Store raw
'result' => ['response' => $result]

// In React — render as text, not HTML
<p>{analysis.result?.response}</p>  // safe — React escapes by default
// Never: <div dangerouslySetInnerHTML={{ __html: analysis.result?.response }} />
```

**Why:** AI can be manipulated via prompt injection to return malicious content.  
Treat AI output like user input — never trusted by default.

---

### 6. Error — Never Expose Ollama Internals to Client

```php
// BAD — exposes internal server details
return response()->json(['error' => $e->getMessage()]);

// GOOD — log internally, return generic message
Log::error('[Ollama] failed', ['error' => $e->getMessage()]);
return response()->json(['status' => false, 'message' => 'Analysis failed.'], 500);
```

---

## What Was Built — File by File

### `backend/app/Services/OllamaService.php`
**Purpose:** Talks to Ollama HTTP API. Single responsibility — sends prompt, returns string.

```php
public function analyze(string $prompt): string
{
    Log::info('[Ollama] Sending request', [
        'model'         => $this->model,
        'prompt_length' => strlen($prompt),
    ]);

    $start    = microtime(true);
    $response = Http::timeout(120)->post("{$this->baseUrl}/api/generate", [
        'model'  => $this->model,
        'prompt' => $prompt,
        'stream' => false,
    ]);
    $elapsed = round(microtime(true) - $start, 2);

    if ($response->failed()) {
        Log::error('[Ollama] Request failed', ['status' => $response->status()]);
        throw new \RuntimeException('Ollama request failed: ' . $response->body());
    }

    Log::info('[Ollama] Response received', ['elapsed_seconds' => $elapsed]);
    return $response->json('response', '');
}
```

**Why timeout(120)?** Large models can take up to 2 minutes on first inference.  
**Why stream: false?** We want the complete response in one shot, not streamed chunks.  
**Why log elapsed_seconds?** Track performance — if it's slow, you'll see it in logs.

---

### `backend/app/Jobs/RunAiAnalysis.php`
**Purpose:** Queue job. Runs in background. Calls OllamaService. Updates DB.

```php
public int $tries   = 3;
public int $timeout = 180;
```

**Why 3 tries?** Ollama can fail if model isn't loaded yet. Retry gives it a chance.  
**Why timeout 180?** Job timeout must be longer than HTTP timeout (120s) + DB update time.

```php
public function handle(OllamaService $ollama): void
{
    $this->analysis->update(['status' => 'processing', 'started_at' => now()]);

    try {
        $prompt = $this->analysis->input['prompt'] ?? '';
        $result = $ollama->analyze($prompt);

        $this->analysis->update([
            'status'       => 'completed',
            'result'       => ['response' => $result],
            'completed_at' => now(),
        ]);
    } catch (\Throwable $e) {
        $this->analysis->update([
            'status'        => 'failed',
            'error_message' => $e->getMessage(),
            'completed_at'  => now(),
        ]);
    }
}
```

**Why `\Throwable` not `\Exception`?**  
Catches PHP errors too, not just exceptions. Safer for production.

---

### `backend/app/Models/AiAnalysis.php`
**Purpose:** Stores every AI request and its result.

```
input  = JSON → { "prompt": "...", "context": "..." }  (what we send to AI)
result = JSON → { "response": "..." }                   (what AI returns)
```

**Why JSON for input/result?**  
Flexible. Tomorrow you can add `context`, `history`, `temperature` to input without changing the schema.

---

### `backend/app/Http/Resources/AiAnalysisResource.php`
**Purpose:** Controls exactly what the client sees. Never expose raw DB data.

```php
'error_message' => $this->when($this->status === 'failed', $this->error_message),
```

**Why conditional?**  
Only send `error_message` when status is `failed`. Cleaner response for other statuses.

---

## Status Flow

```
pending      ← record created, job dispatched
    ↓
processing   ← job picked up, Ollama call started
    ↓
completed    ← Ollama responded, result stored
    OR
failed       ← Ollama errored after 3 retries, error_message stored
```

Client polls `GET /api/ai-analyses/{id}` and checks `data.status`.

---

## Database Table — `ai_analyses`

```
id                  PK
user_id             FK → users (who triggered this)
security_event_id   FK → security_events (optional context)
incident_id         FK → incidents (optional context)
analysis_type       varchar(100)   threat_analysis | log_summary | incident_triage | ...
model_name          varchar(150)   llama3.2 (stored at creation time — model can change later)
status              varchar(30)    pending | processing | completed | failed
input               JSON           { "prompt": "..." }
result              JSON           { "response": "..." }
error_message       text           only on failure
started_at          timestamp      when job started
completed_at        timestamp      when job finished
created_at          timestamp
updated_at          timestamp
```

**Why store model_name?**  
If you change the model tomorrow, old records still show which model ran them. Audit trail.

---

## ENV Variables

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
QUEUE_CONNECTION=database
```

---

## How to Run

```bash
# 1. Install Ollama (ollama.com) then pull model
ollama pull llama3.2

# 2. Start Ollama
ollama serve

# 3. Create jobs table if not done
php artisan queue:table
php artisan migrate

# 4. Start queue worker (keep this running)
php artisan queue:work

# 5. Start Laravel
php artisan serve --port=8000

# 6. Test POST /api/ai-analyses (must be logged in via Sanctum first)
```

---

## Log Trail

```
storage/logs/laravel.log shows:

[AiAnalysisService] Analysis created and job dispatched  {id, type, user_id}
[Job] RunAiAnalysis started                              {id, type, model}
[Ollama] Sending request                                 {model, prompt_length}
[Ollama] Response received                               {elapsed_seconds}
[Job] RunAiAnalysis completed                            {id}

On failure:
[Ollama] Request failed                                  {status, body}
[Job] RunAiAnalysis failed                               {id, error}
```

---

## Suggested Analysis Types

| Type | Prompt direction |
|---|---|
| `threat_analysis` | Analyze a security event for threat indicators |
| `log_summary` | Summarize a batch of log entries |
| `incident_triage` | Suggest severity and next steps for this incident |
| `vulnerability_scan` | Explain this CVE and how to remediate it |
| `report_summary` | Generate plain English summary of a security report |

---

---

# PYTHON LAYER — Future Integration

## Why Python for AI?

Ollama via HTTP is simple. But for advanced AI:
- **RAG** (Retrieval Augmented Generation) — search your DB, inject context into prompt
- **Embeddings** — semantic search over security events
- **Fine-tuning** — train a model on your own security data
- **Sentence transformers** — cluster similar events
- **LangChain / LlamaIndex** — complex AI pipelines

These are Python-first. Laravel just calls Python via HTTP.

---

## Architecture with Python

```
Laravel (PHP)
      ↓ HTTP POST
Python FastAPI Service (port 8001)
      ↓
Ollama / OpenAI / HuggingFace / Local Model
      ↓ result
Python saves to ai_analyses via Laravel API
OR Laravel polls Python for result
```

---

## Step 1 — Python Service (FastAPI)

**File:** `AI_LLM/python/main.py`

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import ollama
import requests

app = FastAPI()

class AnalysisRequest(BaseModel):
    analysis_id: int
    prompt: str
    model: str = "llama3.2"

class AnalysisResponse(BaseModel):
    analysis_id: int
    response: str
    status: str

@app.post("/analyze", response_model=AnalysisResponse)
def analyze(req: AnalysisRequest):
    try:
        result = ollama.generate(model=req.model, prompt=req.prompt)
        return AnalysisResponse(
            analysis_id=req.analysis_id,
            response=result['response'],
            status="completed"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
def health():
    return {"status": "ok"}
```

**Run Python service:**
```bash
cd AI_LLM/python
pip install fastapi uvicorn ollama
uvicorn main:app --port 8001 --reload
```

---

## Step 2 — Laravel Calls Python

Add to `.env`:
```env
PYTHON_AI_URL=http://localhost:8001
```

Add to `config/services.php`:
```php
'python_ai' => [
    'url' => env('PYTHON_AI_URL', 'http://localhost:8001'),
],
```

Create `PythonAiService.php`:

```php
// backend/app/Services/PythonAiService.php

class PythonAiService
{
    public function analyze(int $analysisId, string $prompt, string $model = 'llama3.2'): string
    {
        $response = Http::timeout(180)
            ->post(config('services.python_ai.url') . '/analyze', [
                'analysis_id' => $analysisId,
                'prompt'      => $prompt,
                'model'       => $model,
            ]);

        if ($response->failed()) {
            throw new \RuntimeException('Python AI failed: ' . $response->body());
        }

        return $response->json('response', '');
    }
}
```

---

## Step 3 — Interface to Swap Engines

This is why we use an interface. You can swap Ollama → Python → OpenAI without changing the job.

**File:** `backend/app/Contracts/AiServiceInterface.php`

```php
<?php

namespace App\Contracts;

interface AiServiceInterface
{
    public function analyze(string $prompt): string;
}
```

**OllamaService implements it:**
```php
class OllamaService implements AiServiceInterface
{
    public function analyze(string $prompt): string { ... }
}
```

**PythonAiService implements it:**
```php
class PythonAiService implements AiServiceInterface
{
    public function analyze(string $prompt): string { ... }
}
```

**Bind in AppServiceProvider:**
```php
// Switch engine here — job never changes
$this->app->bind(AiServiceInterface::class, OllamaService::class);
// or
$this->app->bind(AiServiceInterface::class, PythonAiService::class);
```

**Job uses interface — not concrete class:**
```php
public function handle(AiServiceInterface $ai): void
{
    $result = $ai->analyze($this->analysis->input['prompt'] ?? '');
    ...
}
```

**Why this matters:**  
Tomorrow when you switch from Ollama to Python to OpenAI — you change ONE line in AppServiceProvider.  
The job, controller, service — untouched.

---

## Step 4 — RAG with Python (Future)

RAG = give the AI context from your own data before answering.

```
User asks: "Analyze event #42"
        ↓
Python fetches SecurityEvent #42 from DB (via Laravel API)
        ↓
Builds prompt: "Here is a security event: [event data]. Analyze it for threats."
        ↓
Sends enriched prompt to Ollama
        ↓
Better, context-aware response
```

```python
# AI_LLM/python/rag.py

import requests

def build_prompt(analysis_id: int, base_prompt: str, laravel_token: str) -> str:
    # Fetch context from Laravel
    res = requests.get(
        f"http://localhost:8000/api/ai-analyses/{analysis_id}",
        headers={"Authorization": f"Bearer {laravel_token}"}
    )
    context = res.json().get('data', {})
    return f"Context: {context}\n\nTask: {base_prompt}"
```

---

---

# BLUEPRINT — Adding a New AI Model or Provider

Follow these steps every time you want to add a new AI engine.

## Step 1 — Create the Service Class

```
backend/app/Services/[ProviderName]Service.php
```

```php
class OpenAiService implements AiServiceInterface
{
    public function analyze(string $prompt): string
    {
        $response = Http::withToken(config('services.openai.key'))
            ->post('https://api.openai.com/v1/chat/completions', [
                'model'    => 'gpt-4',
                'messages' => [['role' => 'user', 'content' => $prompt]],
            ]);

        return $response->json('choices.0.message.content', '');
    }
}
```

## Step 2 — Add Config

`config/services.php`:
```php
'openai' => [
    'key' => env('OPENAI_API_KEY'),
],
```

`.env`:
```env
OPENAI_API_KEY=sk-...
```

## Step 3 — Bind in AppServiceProvider

```php
// Change this one line to switch engines
$this->app->bind(AiServiceInterface::class, OpenAiService::class);
```

## Step 4 — Done

No other files change. Job, controller, service, routes — all untouched.

---

## Provider Comparison

| Provider | Speed | Cost | Privacy | Use when |
|---|---|---|---|---|
| Ollama (llama3.2) | Medium | Free | 100% local | Development, sensitive data |
| Python + Ollama | Slower | Free | 100% local | RAG, embeddings, complex pipelines |
| OpenAI GPT-4 | Fast | Paid | Cloud | Production, best quality |
| HuggingFace | Varies | Free/Paid | Cloud | Specialized models |
| Gemini | Fast | Paid | Cloud | Alternative to OpenAI |

---

## Security Checklist for Any AI Integration

```
[ ] All endpoints behind auth:sanctum
[ ] Rate limiting on AI endpoints (5/min per user)
[ ] Input validated before reaching AI (min length, type)
[ ] Ownership check — user sees only their own analyses
[ ] AI output treated as untrusted — never rendered as HTML
[ ] Errors logged internally — generic message to client
[ ] model_name stored at creation time (audit trail)
[ ] API keys in .env — never hardcoded
[ ] Python service not exposed publicly — internal only
[ ] Queue worker runs as non-root user in production
```

---

## Files Reference

```
AI_LLM/
├── Start.md                     ← this file
└── python/
    ├── main.py                  ← FastAPI service (to build)
    ├── rag.py                   ← RAG helper (to build)
    └── requirements.txt         ← pip dependencies (to build)

backend/app/
├── Contracts/
│   └── AiServiceInterface.php   ← interface — all AI services implement this
├── Services/
│   ├── OllamaService.php        ← BUILT — talks to Ollama
│   ├── AiAnalysisService.php    ← BUILT — business logic
│   └── PythonAiService.php      ← TO BUILD when Python layer ready
├── Jobs/
│   └── RunAiAnalysis.php        ← BUILT — queued job
├── Models/
│   └── AiAnalysis.php           ← BUILT — DB model
├── Http/
│   ├── Controllers/Api/V1/
│   │   └── AiAnalysisController.php  ← BUILT
│   ├── Requests/
│   │   └── AiAnalysisRequest.php     ← BUILT
│   └── Resources/
│       └── AiAnalysisResource.php    ← BUILT
```
