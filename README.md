# Cevaba Dikkat

**Explainable ranking of open-ended Turkish science answers**
Personal project · Experimental prototype

Cevaba Dikkat is a local web app that scores open-ended student answers in Turkish against a teacher's correct answer. It
shows how each score was reached, so the teacher can check it. It supports the teacher's judgment and does not replace it.

## What it does

The teacher enters a question, the correct answer and the key terms. The app splits each student answer into sentences,
filters out low-quality sentences, and combines two scores into a final score from 0 to 100. It shows the score together
with the signals behind it.

## How the score works

1. **Quality gate.** The student answer is split into sentences. A sentence that gets a low score from both the masked
   language model (MLM) and the acceptability model is not sent to the NLI step.
2. **T, terminology.** How much of the teacher's key terms the answer covers, by lemma and n-gram. The weights are 0.33,
   0.66 and 1.00, and `T = found weight / total weight × 100`.
3. **N, NLI effect.** The teacher's correct answer is the premise and each student sentence is the hypothesis. An
   entailment adds `+p`, a neutral sentence adds `0`, and a contradiction adds `−p`. If there is a contradiction, the
   strongest one is applied.
4. **S, final score.** `S = clip(0, 100, 0.30 × T + 0.70 × N)`.

Three local models from Hugging Face are used:

| Model | Role |
|---|---|
| `dbmdz/bert-base-turkish-128k-cased` | MLM signal for sentence naturalness, without attention |
| `helizac/pair-acceptability-turkish-large` | Second acceptability check |
| `emrecan/bert-base-turkish-cased-allnli_tr` | NLI between the correct answer and the student sentence |

If a model fails to load, only its signal is skipped and the result says so. The app never presents that failure as a
correctness result.

## Running it

Open two terminals.

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

```sh
cd frontend
npm install
npm run dev
```

- App: <http://localhost:5173>
- API docs: <http://localhost:8000/docs>

The first analysis downloads the three models, so it can take a while on a slow connection. `requirements.txt` installs
the CPU build of PyTorch, so no NVIDIA GPU is needed.

## Tests

```sh
PYTHONPATH=backend python3 -m unittest discover -s backend/tests -v
cd frontend && npm run build
```

## Limitations

- This is an experimental prototype. It does not decide scientific correctness or judge a student's ability.
- The Turkish lemma step uses a light, deterministic suffix normalization so that no external Java service is needed.
  For real research use, replace it with a full morphological analyzer such as Zemberek. The code is isolated in
  `backend/app/text.py` for that purpose.
- NLI can only compare claims that the teacher's correct answer contains. Write the correct answer short and clear, and
  include the scientific relationship the students are expected to give.

## Built with

Python, FastAPI, PyTorch and Hugging Face Transformers on the backend. React, Vite and Tailwind CSS on the frontend.

## License

GPL-2.0. See [`LICENSE`](LICENSE).
