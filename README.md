# Gemini Reflections Journal

A user-authenticated, full-stack personal reflections and journaling web application powered by **Google Gemini 3.6 Flash** and **Cloud Firestore** with strict user-level data isolation and Google Sign-In authentication.

---

## Architecture Overview

- **User Identity**: Firebase Authentication (Federated Google Sign-In with zero password storage in application code).
- **Backend Storage**: Cloud Firestore with owner-bound security rules (`request.auth.uid == userId`) ensuring cross-user isolation.
- **AI Processing Engine**: Gemini 3.6 Flash API with a resilient model fallback ladder (`gemini-3.6-flash` → `gemini-3.1-flash-lite` → `gemini-flash-latest` → `gemini-3.7-flash`).
- **Backend API & Hosting**: Express.js server hosted on Google Cloud Run proxying all AI requests to keep secrets server-side.

---

## 1. Environment & Prerequisites

### 1.1 Enable Required Google Cloud APIs
Run the following commands using the `gcloud` CLI:
```bash
gcloud services enable \
  run.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com \
  generativelanguage.googleapis.com
```

### 1.2 Install CLI Tools
- [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install)
- [Firebase CLI (`firebase-tools`)](https://firebase.google.com/docs/cli)
- [Node.js (v20+)](https://nodejs.org/)

---

## 2. Secret Management Setup

Gemini API keys must **never** be exposed in client code or frontend bundles. Use Google Cloud Secret Manager to securely supply the key to Cloud Run.

```bash
# 1. Create and populate the GEMINI_API_KEY secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 2. Grant the Cloud Run compute service account access to read the secret
PROJECT_NUMBER=$(gcloud projects describe $(gcloud config get-value project) --format="value(projectNumber)")

gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

## 3. Database Security Configuration (Cloud Firestore)

Deploy the following security rules to prevent unauthorized reads and writes across different users:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User-isolated documents: only authenticated owners can read or write their entries and reflections
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /{document=**} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

Deploy the rules via Firebase CLI:
```bash
firebase deploy --only firestore:rules
```

---

## 4. Cloud Run Deployment Flow

### 4.1 Deploy Container to Cloud Run
Deploy the application directly from source:
```bash
gcloud run deploy gemini-reflections-journal \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest" \
  --port 3000
```

### 4.2 Required Campaign Labeling
To register and verify the deployment for the challenge, apply the required campaign label:
```bash
gcloud run services update gemini-reflections-journal \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

---

## 5. Local Development

1. Create a `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
2. Configure `GEMINI_API_KEY` in `.env`.
3. Start the full-stack development server:
   ```bash
   npm run dev
   ```
4. Access the web interface at `http://localhost:3000`.
