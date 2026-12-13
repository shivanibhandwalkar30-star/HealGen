# HEALGEN — AI-Powered Healthcare Report Explanation Assistant

HEALGEN is a full-stack generative AI healthcare education web application built with **React**, **Vite**, **Tailwind CSS**, **Node.js**, **Express**, **SQLite**, and the **Google Gemini API (`@google/genai`)**. It supports multiple password-protected user profiles, a doctor directory with a private saved care team, per-user chatbot history, sample medical report explanation (PDF, JPG, PNG), a curated medical terminology dictionary, and a medicine reference with general uses, step-by-step usage guidance, warnings, and interactions.

> **Educational Disclaimer:** HEALGEN provides general healthcare education only. It does **not** diagnose medical conditions, prescribe medications, or recommend treatments. Always consult a qualified physician or healthcare professional regarding medical reports or symptoms.

---

## Project Architecture

```text
HealGen/
├── client/                         # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/             # Sidebar, DisclaimerBanner, StatCard
│   │   ├── data/                   # Fictional sample reports for testing
│   │   ├── pages/                  # Auth, Dashboard, ReportAnalyzer, Chatbot,
│   │   │                           # Dictionary, Doctors, Medicines, Profile, Safety
│   │   ├── services/               # REST API client with bearer-token auth (api.js)
│   │   ├── styles/                 # Tailwind CSS & theme utilities
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tailwind.config.js
│   └── vite.config.js              # Proxies /api to http://localhost:5000
├── scripts/                        # Dev launcher, Cloudflare tunnel, dev+tunnel launcher
├── server/                         # Node.js + Express backend
│   ├── src/
│   │   ├── config/                 # dotenv environment config (env.js)
│   │   ├── controllers/            # Auth, User, Doctor, Medicine, Report, Chat, Dictionary, Health
│   │   ├── data/                   # Curated medical dictionary, doctors, and medicines
│   │   ├── db/                     # SQLite schema, seeding, and query helpers
│   │   ├── middleware/             # Helmet, CORS, rate limiters, auth, Multer + magic-byte checks
│   │   ├── routes/                 # REST route definitions
│   │   ├── services/
│   │   │   ├── ai/                 # Google Gen AI SDK service & separate prompts
│   │   │   ├── auth/               # Password hashing and JWT sessions
│   │   │   ├── ocr/                # Sharp preprocessing + Tesseract.js OCR
│   │   │   ├── pdf/                # pdf-parse PDF text extraction
│   │   │   └── safety/             # Emergency detection, diagnosis/Rx refusal, sanitization
│   │   ├── server.js               # Express entry point
│   │   └── data/healgen.db         # Local SQLite database (created automatically)
│   └── .env.example
└── samples/                        # Fictional sample reports (.pdf, .png, .txt) for testing
```

---

## Key Features & Safety Controls

- **Multi-User Accounts & Profiles:** Email + password sign-in with bcrypt-hashed passwords and JWT sessions. Every user has a separate profile, saved doctor list, and chatbot history.
- **Doctors Directory & My Doctors:** Search/filter a fictional specialty directory, save doctors to your private profile, add your own custom doctors, set a primary doctor, and keep clinic/phone/notes.
- **Home Dashboard:** Live backend & Gemini status, session statistics, recent session analyses, fictional sample quick-launchers, doctor/medicine shortcuts, and quick navigation.
- **Medical Report Upload & Review:** Drag-and-drop PDF, JPG, and PNG upload (up to 10 MB). Validates extensions, MIME types, and binary magic bytes. Extracts PDF text (`pdf-parse`) or scanned image text (`sharp` + `tesseract.js` OCR) strictly in memory and displays it for user review and consent before AI analysis.
- **AI Report Explanation & Summarization:** Uses separate Gemini prompts for structured explanation and plain-English summarization. Preserves exact reported values and units, explains reference ranges only when provided in the report, identifies missing/unclear data, and distinguishes document data from AI explanations.
- **AI Healthcare & Medication Chatbot:** Multi-turn educational Q&A stored per profile, with emergency symptom detection (directing users to 911 / 112 / 999) and refusal guardrails for personal diagnosis or prescription requests. It can explain general medicine uses, typical labeled instructions, warnings, and interactions.
- **Medicine Dictionary:** Search curated medicines by name, brand, category, or use. Each entry includes general uses, numbered how-to-take/use steps, typical labeled dose ranges (not a personal prescription), foods or situations to avoid, warnings, side effects, interactions, storage, and when to seek help. Unknown medicines can be looked up with Gemini AI as a fallback.
- **Medical Dictionary:** Searchable terminology catalog across Blood Tests, Body Systems, Medical Measurements, Vital Signs, and Organ Function, plus Gemini-powered AI explanations for any custom term.
- **Privacy-First Design:** Uploaded report files are processed in volatile memory (`multer.memoryStorage()`), never permanently saved on the server, and medical payloads are never written to server logs. Account details, saved doctors, and chat history are stored locally in SQLite with per-user access control.
- **Email-verified accounts & password reset:** New accounts confirm a 6-digit code sent by email, and forgot-password uses the same OTP flow. Codes are hashed, single-use, expire after 10 minutes, and lock after repeated failures. Gmail SMTP works out of the box; when SMTP is not configured in development, codes are printed in the server terminal instead.

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend health check, uptime, Gemini, and email configuration status |
| `POST` | `/api/auth/register` | Request a registration verification code (step 1) |
| `POST` | `/api/auth/register/verify` | Verify the code and create the account (step 2) |
| `POST` | `/api/auth/login` | Sign in and receive a JWT |
| `POST` | `/api/auth/password-reset/request` | Email a password reset code |
| `POST` | `/api/auth/password-reset/verify` | Verify the code and set a new password |
| `GET` | `/api/auth/me` | Current user profile, settings, and activity stats |
| `PATCH` | `/api/auth/me` | Update personal and health details |
| `POST` | `/api/auth/me/password` | Change the current account password |
| `DELETE` | `/api/auth/me` | Delete the account and its saved data |
| `GET` | `/api/doctors` | Search/filter the doctor directory (`?search=&specialty=`) |
| `GET` | `/api/doctors/:id` | One directory doctor |
| `GET` | `/api/doctors/me/doctors` | Doctors saved to the signed-in profile |
| `POST` | `/api/doctors/me/doctors` | Save a directory doctor or add a custom doctor |
| `PATCH` | `/api/doctors/me/doctors/:id` | Update notes/phone or set primary |
| `DELETE` | `/api/doctors/me/doctors/:id` | Remove a saved doctor |
| `GET` | `/api/medicines` | Search curated medicines (`?search=&category=`) |
| `GET` | `/api/medicines/:id` | Full medicine details with usage steps |
| `POST` | `/api/medicines/explain` | AI education fallback for an unknown medicine |
| `POST` | `/api/reports/upload` | Upload PDF, JPG, or PNG (`report` field); extract & return text |
| `POST` | `/api/reports/analyze` | Analyze reviewed report text + consent with Gemini AI |
| `POST` | `/api/chat` | Multi-turn education chat with safety guardrails (auth required) |
| `GET` | `/api/chat/history` | Signed-in user's saved chatbot messages |
| `DELETE` | `/api/chat/history` | Clear the signed-in user's chat history |
| `GET` | `/api/dictionary` | List/filter curated medical dictionary entries (`?search=&category=`) |
| `POST` | `/api/dictionary/explain` | Generate a simple-English AI explanation for any medical term |

---

## Setup & Local Execution

### 1. Prerequisites
- **Node.js** v20.19+ or v22.12+ (required by Vite 7)
- **npm** v10+
- A **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### 2. Install Dependencies

Backend:
```bash
cd server
npm install
```

Frontend:
```bash
cd client
npm install
```

### 3. Configure Server Environment

Copy `server/.env.example` to `server/.env` and add your Gemini API key:
```bash
cp server/.env.example server/.env
```

Edit `server/.env`:
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=change_this_to_a_long_random_secret
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE_MB=10
# Optional: DB_PATH=./data/healgen.db

# Email OTP (Gmail SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your.email@gmail.com
SMTP_PASS=your_16_character_app_password
MAIL_FROM=HEALGEN <your.email@gmail.com>
```

> Never place your `GEMINI_API_KEY` inside `client/`. All Gemini calls happen exclusively on the Express backend.

> The SQLite database is created automatically at `server/data/healgen.db`. Set `DB_PATH` to use a different location. This database stores accounts, profiles, saved doctors, and chat history only—not uploaded report files or extracted report text.

### 3b. Email OTP Setup (Gmail)

Registration and password reset require a 6-digit email code. The fastest free option is a Gmail App Password:

1. Open [Google Account Security](https://myaccount.google.com/security) and enable **2-Step Verification**.
2. Open [App Passwords](https://myaccount.google.com/apppasswords).
3. Create an app named `HEALGEN`.
4. Copy the **16-character password** Google shows (spaces are ignored).
5. Set these values in `server/.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your.email@gmail.com
SMTP_PASS=the16characterapppassword
MAIL_FROM=HEALGEN <your.email@gmail.com>
```

Restart the backend. `GET /api/health` should report `"emailConfigured": true`.

Send a test email to confirm the SMTP settings:

```bash
npm --prefix server run email:test -- you@example.com
```

If SMTP is not configured while `NODE_ENV=development`, HEALGEN prints the OTP in the backend terminal instead of emailing it, so you can still test the flow. In production, registration and password reset return an error until SMTP is configured.

> App Passwords require 2-Step Verification. Google Workspace accounts may need an administrator to allow them. Never commit `server/.env` or share the app password.

### 4. Run Backend and Frontend Servers

You can start both servers from the project root (`HealGen/`):
```bash
npm run dev
```

Or start them in two separate terminals:

Start the Express backend (Terminal 1):
```bash
cd server
npm run dev
```

Start the React Vite frontend (Terminal 2):
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Public Access with Cloudflare Tunnel

HEALGEN includes ready-to-use Cloudflare Tunnel support, so you can open the app from another device or share it temporarily without opening router ports.

### Option A — Quick tunnel (no Cloudflare account)

1. Start the app normally:
   ```bash
   npm run dev
   ```
2. In a second terminal, start the tunnel:
   ```bash
   npm run tunnel
   ```
3. Wait a few seconds. The terminal prints a public URL like:
   ```text
   https://random-words-here.trycloudflare.com
   ```
   The same URL is also written to `.tunnel-url.txt`.

Open that link on any phone, tablet, or computer. Keep both terminals running.

**Or start everything with one command:**
```bash
npm run dev:tunnel
```
This starts the backend, frontend, and tunnel together. The public URL appears in the same terminal.

> Quick-tunnel URLs are temporary and change every time you restart the tunnel. Anyone with the link can reach the sign-in page, so share it carefully.

### Option B — Named tunnel (stable hostname)

1. Create a tunnel in the Cloudflare Zero Trust dashboard and copy its tunnel token.
2. Add the token to the project-root `.env` file (create it if needed):
   ```env
   CLOUDFLARE_TUNNEL_TOKEN=your_tunnel_token_here
   ```
   Or set it in your shell before starting the tunnel.
3. Configure the tunnel’s public hostname to point to:
   ```text
   http://localhost:5173
   ```
4. Start the app and tunnel:
   ```bash
   npm run dev
   npm run tunnel
   ```
   The script will use `cloudflared tunnel run --token ...` instead of a quick tunnel.

If you use a custom domain, tell Vite to accept it:
```env
TUNNEL_ALLOWED_HOSTS=healgen.example.com
```
Then restart the dev server.

### Tunnel requirements and safety notes

- `cloudflared` is required. This machine already has it; on a fresh machine the script can auto-download it on Windows/Linux, or install it with `brew install cloudflared` on macOS.
- Only port **5173** needs tunneling. Vite proxies `/api` requests to the Express server on port 5000.
- The app always requires sign-in, but a quick tunnel is still a **public URL**. For anything beyond a quick demo, use a named tunnel and put **Cloudflare Access** in front of it.
- Do not put real medical reports or identifiable health information into a publicly tunneled demo.

---

## Testing with Fictional Sample Reports

Ready-to-use fictional sample reports are included in `samples/`:
- `samples/fictional_lab_report.pdf` (for PDF extraction testing)
- `samples/fictional_lab_report.png` (for Sharp + Tesseract OCR testing)
- `samples/fictional_lab_report.txt` (plain-text reference)

You can also load any of the 3 built-in fictional sample panels directly from the Dashboard or Report Explainer UI.
