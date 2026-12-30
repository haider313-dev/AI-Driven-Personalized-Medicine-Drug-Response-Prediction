# MedPulse AI

MedPulse AI is a full-stack personalized medicine and drug-response prediction application. It provides a responsive patient checkup interface, symptom-based medication recommendations, patient and report management, and a doctor-facing administration dashboard.

The backend is an Express API that stores data in MongoDB when configured or in server memory when MongoDB is unavailable. The frontend is a dependency-free HTML, CSS, and JavaScript application served by the same Express process.

> **Medical disclaimer:** This project is a demonstration and educational application, not a certified medical device or a substitute for professional medical advice. Medication and test suggestions must be reviewed by a qualified healthcare professional.

## Features

- User signup and login with secure password hashing
- Doctor/admin login and role-protected administration routes
- 24-hour signed session cookies
- Symptom-based checkup flow with age, gender, pregnancy status, and medical history
- Dataset-assisted medicine matching from bundled CSV data
- Patient record and visit-history management
- Prescription/review slip generation
- Report history with deletion controls
- User feedback submission
- Doctor dashboard with:
  - User, patient, report, and feedback totals
  - Login activity
  - Checkup reports
  - User feedback
- MongoDB persistence with automatic in-memory fallback
- Responsive light and dark themes

## Technology Stack

- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** Custom HMAC-SHA256 session tokens and `scrypt` password hashing
- **Frontend:** HTML5, CSS3, and vanilla JavaScript
- **Data:** CSV and XLSX datasets stored in `uploads/`

## Project Structure

```text
.
├── frontend/
│   ├── app.js           # Shared frontend logic and API calls
│   ├── style.css        # Shared responsive styles
│   ├── index.html       # Landing page
│   ├── signup.html      # Patient registration
│   ├── login.html       # Patient login
│   ├── dashboard.html   # Patient dashboard
│   ├── symptoms.html    # Checkup workflow
│   ├── results.html     # Prescription/review result
│   ├── reports.html     # Saved report history
│   ├── patient.html     # Patient records
│   └── doctor.html      # Doctor/admin panel
├── middleware/
│   └── auth.js          # Session token and cookie middleware
├── models/
│   ├── User.js
│   ├── Patient.js
│   └── Prediction.js
├── uploads/             # Included health and medicine datasets
├── server.js            # Express server, API routes, and database models
├── package.json
└── package-lock.json
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB (optional; the app runs without it using temporary memory)

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/haider313-dev/AI-Driven-Personalized-Medicine-Drug-Response-Prediction.git
   cd AI-Driven-Personalized-Medicine-Drug-Response-Prediction
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create or update `.env` in the project root:

   ```dotenv
   PORT=5000
   NODE_ENV=development
   JWT_SECRET=replace-with-a-long-random-secret
   MONGO_URI=mongodb://127.0.0.1:27017/medpulse
   ```

   `MONGO_URI`, `MONGODB_URI`, and `MONGO_URL` are accepted by the server. If none is set, data is kept in local memory and is lost when the process restarts.

4. Start the application:

   ```bash
   npm start
   ```

5. Open <http://localhost:5000>.

## MongoDB Setup

### Local MongoDB

```bash
mongod --dbpath ./data/db
```

Then set:

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/medpulse
```

### MongoDB Atlas

Create a database and use its connection string:

```dotenv
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority
```

Replace placeholders without committing credentials to source control.

## Usage

### Patient Workflow

1. Open the application and create an account with **Sign Up**.
2. Sign in from **Login**.
3. Open **Checkup**.
4. Enter the patient's name, age, gender, pregnancy status, and relevant medical history.
5. Select symptoms and add any additional observations.
6. Review the generated medicine/checkup recommendation and prescription slip.
7. Submit the checkup to save it.
8. View saved records in **Reports** or **Patients**.

### Doctor/Admin Workflow

1. Open the doctor/admin login page.
2. Sign in using the doctor account configured in `server.js`.
3. Review aggregate counts, login logs, reports, and feedback.
4. Clear selected reports, login logs, or feedback entries.

Before deployment, replace the hard-coded doctor email/password constants in `server.js` with environment-backed configuration and strong credentials.

## API Overview

All API requests use JSON except where static pages are served directly.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/auth/me` | Public/session | Get the current signed-in user |
| `POST` | `/api/auth/signup` | Public | Create a patient account |
| `POST` | `/api/auth/login` | Public | Sign in a patient |
| `POST` | `/api/auth/admin-login` | Public | Sign in the doctor/admin |
| `POST` | `/api/auth/logout` | Session | Clear the session cookie |
| `GET` | `/api/records` | Session | Get patient records and reports |
| `POST` | `/api/predict` | Session | Save a checkup prediction |
| `DELETE` | `/api/records` | Session | Clear reports for the signed-in user |
| `POST` | `/api/feedback` | Session | Submit feedback |
| `GET` | `/api/doctor/overview` | Doctor | Get dashboard statistics and lists |
| `DELETE` | `/api/doctor/logs` | Doctor | Clear login logs |
| `DELETE` | `/api/doctor/feedbacks` | Doctor | Clear feedback |
| `DELETE` | `/api/doctor/reports/:id` | Doctor | Delete one report |

Example signup request:

```bash
curl -i -c cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo Patient","email":"patient@example.com","password":"change-me"}' \
  http://localhost:5000/api/auth/signup
```

Example authenticated prediction request:

```bash
curl -i -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{
    "patientName":"Demo Patient",
    "age":30,
    "gender":"Female",
    "pregnancyStatus":"Not Pregnant",
    "medicalHistory":"None",
    "symptoms":["Low-Grade Fever / Chills","Mild Headache"],
    "assessment":{
      "title":"Fever / Headache / Body Ache",
      "medicineToTake":"Paracetamol 500mg"
    }
  }' \
  http://localhost:5000/api/predict
```

## Data Files

The application bundles several datasets in `uploads/` for local reference and frontend matching:

- `Disease_symptom_and_patient_profile_dataset.csv`
- `medicine_dataset.csv`
- `heart.csv`
- `HepatitisCdata.csv`
- `GDSC_DATASET.csv`
- `GDSC2-dataset.csv`
- `Compounds-annotation.csv`
- `Cell_Lines_Details.xlsx`
- Additional global health and patient profile datasets

The currently active frontend loader primarily parses the disease and medicine CSV files.

## Deployment Notes

- Set `PORT` to the port supplied by the hosting platform.
- Set `NODE_ENV=production`.
- Set `JWT_SECRET` to a unique, cryptographically random value.
- Set `MONGO_URI` to a persistent database.
- Use HTTPS in production so secure session cookies are enabled automatically.
- Serve the app from the repository root so `/frontend` and `/uploads` resolve correctly.
- The frontend uses a production API base for `*.vercel.app` hosts; update that URL in `frontend/app.js` if deploying to a different backend.
- Keep `.env`, database credentials, and private keys out of Git.

## Development

Start the server with:

```bash
npm start
```

The server runs the static frontend and API on the same origin. Changes to `server.js` require restarting the process; frontend changes are reflected after refreshing the browser.
