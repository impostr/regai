# RegAI

AI-powered regulatory workflow automation for CDSCO.

## Setup

### 1. Install Python dependencies

```bash
pip install -r requirements.txt
python -m spacy download en_core_web_lg
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
```

### 3. Run backend

```bash
uvicorn backend.main:app --reload --port 8000
```

### 4. Run frontend

```bash
cd frontend && npm install && npm run dev
```

### 5. Open app

Visit `http://localhost:5173`

## API Docs

Visit `http://localhost:8000/docs` for interactive Swagger UI.

## Running Tests

```bash
pytest tests/ -v
```

## Modules

| Module | Route | Description |
|--------|-------|-------------|
| 1. Anonymisation | POST /api/anonymise | PII/PHI de-identification |
| 2. Summarisation | POST /api/summarise | Document summarisation |
| 3. Completeness  | POST /api/completeness | Field completeness check |
| 4. Classification| POST /api/classify | SAE severity classification |
| 5. Inspection    | POST /api/inspect | Inspection report generation |

## GitHub Submission

Go to Settings → Collaborators → Add people → search `indiaaihackathon25`
