# HeartRisk AI

A full-stack heart-disease risk prediction system with **federated learning**, **SHAP explainability**, **differential privacy**, **secure aggregation (simulated)** and **fairness analysis**.

A doctor enters 13 clinical fields and gets a risk score with a SHAP explanation of *why*. Behind the scenes, three simulated hospitals train a shared model without pooling patient data, and an admin can audit the privacy budget and per-group fairness.

> **Decision support only.** HeartRisk AI is a student/demo project. It is not a medical device and its output is not a diagnosis.

<!-- Add screenshots after retaking them with the new UI:
![Prediction result](docs/screenshots/result.png)
![FL Training](docs/screenshots/fl-training.png)
-->

---

## Architecture

| Layer | Tech |
|---|---|
| Frontend | React + Vite (plain JS, React Router, recharts), JWT in localStorage. "Clinical journal" design (Fraunces + IBM Plex Mono) |
| Backend | FastAPI (Python), PBKDF2 password hashing, JWT auth with roles, CORS |
| Database | PostgreSQL (SQLAlchemy ORM): users, hospitals, patients, predictions, fl_rounds, model_versions, fairness_metrics |
| ML | scikit-learn + XGBoost pipelines (Logistic Regression, Random Forest, XGBoost, ANN/MLP), numpy logistic regression for FL |
| Explainability | SHAP (TreeExplainer on XGBoost), deletion test |
| Federated learning | Flower (real server + 3 threaded clients): FedAvg and FedProx |
| Privacy | Differential privacy: client-side update clipping + Gaussian noise, plain-numpy RDP accountant for epsilon |
| Secure aggregation | Pairwise-masking **simulation** (masks cancel in the sum) |
| Fairness | Per-group recall / F1 / AUC / n on the held-out test set (hospital, sex, age) |

**Data flow:** doctor enters data (React) → backend processes it (FastAPI) → model predicts and SHAP explains (Python) → result shown (React). Federated learning runs separately and logs every round to the database for the admin to watch.

---

## Requirements

- Python 3.13
- Node.js 22
- PostgreSQL 18 (with pgAdmin)
- Tested on Windows

## Setup

1. **Get the code and install Python packages**

   ```bat
   git clone https://github.com/gaurav8228/federated-heart-risk.git
   cd federated-heart-risk
   python -m venv venv
   venv\Scripts\pip.exe install -r requirements.txt
   ```

2. **Create the database.** In pgAdmin: right-click *Databases*, then *Create*, then *Database*, and name it `heartrisk`.

3. **Create `.env`** in the project root (copy `.env.example` and use your own password and port):

   ```
   DATABASE_URL=postgresql+psycopg2://<user>:<password>@localhost:<port>/heartrisk
   SECRET_KEY=<any-long-random-string>
   ```

   Never commit this file. Check your PostgreSQL port in pgAdmin (the default is 5432). If you get "connection refused", make sure the PostgreSQL service is running and the port matches.

4. **Download the data and build the models** (model files are not stored in git):

   ```bat
   venv\Scripts\python.exe ml\download_data.py
   venv\Scripts\python.exe ml\train.py
   venv\Scripts\python.exe ml\explain.py
   ```

5. **Seed the database and start the backend**

   ```bat
   venv\Scripts\python.exe -m backend.seed
   venv\Scripts\uvicorn.exe backend.main:app --reload
   ```

6. **Start the frontend** in a second terminal:

   ```bat
   cd frontend
   npm install
   npm run dev
   ```

   Open **http://localhost:5173**.

7. **Check everything works** (the backend must be running):

   ```bat
   venv\Scripts\python.exe backend\test_api.py
   ```

   It should end with `ALL TESTS PASSED`.

8. **Fill the charts and tables** (optional, but the FL Training and Admin pages stay empty until you do):

   ```bat
   venv\Scripts\python.exe fl\run_fl.py --strategy fedavg --rounds 20 --mu 0.0
   venv\Scripts\python.exe fl\run_fl.py --strategy fedprox --rounds 20 --mu 0.1
   venv\Scripts\python.exe fl\run_fl.py --strategy fedavg --rounds 20 --dp --clip 1.0 --noise 1.0
   venv\Scripts\python.exe -m ml.fairness
   ```

---

## Accounts

Anyone can sign up from the login page. Signup **always creates a doctor**, and a request that tries to set a role is ignored. Admin accounts come from the seed script or from an existing admin.

### Demo logins

| Role | Email | Password |
|---|---|---|
| Doctor | `doctor@hospital.com` | `Doctor@123` |
| Admin | `admin@hospital.com` | `Admin@123` |

Demo accounts are for local use only. Change them for any real deployment.

---

## Features by page

| Page | What it does |
|---|---|
| Login / Signup | JWT login (8-hour token); signup always creates a doctor |
| Dashboard | Risk-level and risk-over-time charts, recent predictions |
| New Prediction | Grouped 13-field form with unit hints, range checks and a "Load sample patient" button |
| Result | Risk score with Low / Moderate / High label, SHAP key factors and chart, printable one-page report, what-if sliders (preview only, nothing is saved) |
| History | Search, filter by risk level, sort, pagination, View to reopen a saved result |
| Models | 4-model comparison table and the SHAP summary plot |
| FL Training | Run selector, accuracy chart, compare-runs overlay, hospital cards, epsilon ("Not private" for non-DP runs) |
| Admin (admin only) | Start/Stop federated learning, privacy-vs-accuracy chart, fairness tables |
| Settings | Profile and logout |

Risk labels: **Low** under 40%, **Moderate** 40 to 65%, **High** over 65%.

### Admin: running FL from the UI

Log in as admin, open the Admin page, choose FedAvg or FedProx, set the rounds, optionally tick DP and SecAgg, and press **Start**. The chart updates live. **Stop** halts the run. Only one run can be active at a time, and doctors cannot start or stop runs. You can also run FL from the terminal (below).

---

## Running federated learning from the terminal

```bat
:: FedAvg
venv\Scripts\python.exe fl\run_fl.py --strategy fedavg --rounds 20 --mu 0.0

:: FedProx
venv\Scripts\python.exe fl\run_fl.py --strategy fedprox --rounds 20 --mu 0.1

:: FedAvg with differential privacy (clip + Gaussian noise)
venv\Scripts\python.exe fl\run_fl.py --strategy fedavg --rounds 20 --dp --clip 1.0 --noise 1.0

:: FedAvg with secure aggregation (pairwise-masking simulation; works with or without --dp)
venv\Scripts\python.exe fl\run_fl.py --strategy fedavg --rounds 20 --secagg

:: SecAgg self-test (masked sum == plain sum)
venv\Scripts\python.exe fl\secagg.py

:: privacy / utility sweep (several noise levels, fast, no server)
venv\Scripts\python.exe fl\dp_sweep.py
```

Each run writes one row per round to `fl_rounds` (accuracy, epsilon, communication cost). The FL Training and Admin pages read them through `GET /api/fl/rounds`.

The federated model is a numpy logistic regression, because FedAvg cannot average XGBoost trees. XGBoost powers the prediction page.

## Running the fairness analysis

```bat
venv\Scripts\python.exe -m ml.fairness
```

Prints per-group tables (n, recall, F1, AUC, accuracy), warns when a group has fewer than 30 patients, and saves rows to `fairness_metrics`. The Admin page reads them through `GET /api/eval/fairness`.

---

## API overview

Interactive docs are at **http://localhost:8000/docs** while the backend is running.

| Method | Path | Access |
|---|---|---|
| GET | `/health` | public |
| POST | `/api/auth/login` | public |
| POST | `/api/auth/signup` | public (always creates a doctor) |
| GET | `/api/auth/me` | JWT |
| POST | `/api/auth/register` | admin |
| POST | `/api/predict` | JWT (saves patient and prediction) |
| POST | `/api/predict/preview` | JWT (what-if; saves nothing) |
| GET | `/api/predictions`, `/api/predictions/{id}` | JWT |
| GET | `/api/patients` | JWT |
| GET | `/api/models`, `/api/eval/shap-summary` | JWT |
| GET | `/api/eval/fairness` | JWT |
| GET | `/api/fl/rounds`, `/api/fl/status` | JWT |
| POST | `/api/fl/start`, `/api/fl/stop` | admin |

---

## Results (held-out test set)

| Model | Accuracy | F1 | AUC |
|---|---|---|---|
| Logistic Regression | 0.8152 | 0.8350 | 0.8944 |
| Random Forest | 0.7989 | 0.8230 | 0.9055 |
| XGBoost (used for predictions) | 0.8315 | 0.8531 | 0.8914 |
| ANN (MLP) | 0.8098 | 0.8325 | 0.9059 |

Federated learning (20 rounds) matches centralized logistic regression: accuracy about 0.80 and AUC about 0.90.

Privacy vs accuracy (FedAvg, 20 rounds, clip 1.0, delta 1e-5):

| Noise | Epsilon | Accuracy |
|---|---|---|
| 0.0 (no DP) | infinite | 0.7989 |
| 0.5 | 91.51 | 0.7337 |
| 1.0 | 31.51 | 0.6739 |
| 2.0 | 13.26 | 0.6250 |
| 4.0 | 6.00 | 0.5652 |

---

## Project structure

```
backend/    FastAPI app, auth, database models, seed script, API tests
frontend/   React + Vite app
ml/         Data download, preprocessing, training, SHAP, fairness
fl/         Federated learning: model, data split, runner, DP, SecAgg, sweep
data/       Dataset (downloaded by ml/download_data.py)
docs/       Architecture diagram and screenshots
SPEC.md     Full specification
PROGRESS.md Build log
```

---

## Limitations

- **About 250 patients per hospital.** The UCI dataset has only 920 rows split across three hospitals, so each client trains on roughly 240 to 250 patients. Metrics are correspondingly noisy, and some fairness groups fall under 30 patients.
- **Simulated federated learning on one machine.** All three hospital clients run as threads against a local Flower server. There is no real network and no multi-node deployment.
- **Simple RDP accountant.** The privacy accountant in `fl/dp.py` is a from-scratch Gaussian RDP composition, a readable teaching implementation and not a production library. Treat the reported epsilon as indicative, not a formal guarantee.
- **SecAgg is a simulation, not a cryptographic protocol.** `fl/secagg.py` implements the pairwise-masking building block only. There is no key exchange and no dropout handling.
- **DP lowers accuracy.** Noise on updates visibly reduces test accuracy, as the sweep table shows.
- **Results differ from the design mockup.** The 87.4% accuracy and epsilon of 5.0 in the original mockup were illustrative. Real numbers are in the Results section.
- **Decision support only.** Predictions and what-if results are not a medical diagnosis and must not replace clinical judgement.
- **Docker is future work.** The app runs as three separate services (React, FastAPI, PostgreSQL) started directly on the host; containerization is planned.

## License

Add a license of your choice (for example MIT) before making the repository public.