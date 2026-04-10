# Dhaka EcoWatch - Role Based Auth MVP

React + TypeScript + Vite implementation of a role-based authentication and approval system for an environmental platform.

## Roles

- General account
- Government account
- Admin account

Security enforcement:

- No public admin signup.
- Government accounts are pending until admin approval.
- Admin requests are only created from an admin-only page.

## Delivered Modules

- Authentication flow (sign up/sign in/sign out)
- Role-based route protection
- Public General signup form
- Public Government request form
- Admin-only admin request form
- Admin approval system for government and admin requests
- Government dashboard for assigned area action updates
- Admin dashboard for user management, environmental edits, settings, and officer assignment
- Email alert logic for moderate/high risk changes with duplicate prevention
- Mock data and seeded demo users

## Tech Stack

- React
- TypeScript
- Vite
- React Router
- LocalStorage mock persistence (MVP)

## Required Pages

- `/signup`
- `/signin`
- `/dashboard`
- `/assistant`
- `/government`
- `/admin`
- `/admin/request-admin`

## Seed Credentials

- Admin: `riazulrocky@gmail.com` / `Admin123`
- Government: `rafiq@dncc.gov.bd` / `Gov@123`
- General: `ayesha@example.com` / `User@123`
- Uttara General Alert Recipient: `mehedihasana25@gmail.com` / `User@123`
- Uttara Government Alert Recipient: `sheikhforid138@gmail.com` / `Gov@123`

## Project Structure

```text
src/
  App.tsx
  main.tsx
  styles.css
  types/
    auth.ts
  data/
    mockData.ts
  services/
    authService.ts
    alertService.ts
    storage.ts
  context/
    AuthContext.tsx
  components/
    AppShell.tsx
    ProtectedRoute.tsx
  pages/
    SignUpPage.tsx
    SignInPage.tsx
    DashboardPage.tsx
    GovernmentDashboardPage.tsx
    AdminDashboardPage.tsx
    AdminRequestPage.tsx
    NotFoundPage.tsx
```

## Run

```bash
npm install
npm run dev:all
```

App URL: `http://localhost:5173`

## Notes

- Passwords are plain text in localStorage only for MVP demonstration.
- Email alerts are simulated in-app and stored as alert messages.
- Duplicate alert prevention key format: `areaId:riskLevel:userId`.

## Real Gmail Email Setup

1. Copy `.env.example` to `.env`.
2. Set your Gmail and App Password:
  - `GMAIL_USER=yourgmail@gmail.com`
  - `GMAIL_APP_PASSWORD=your_16_digit_app_password`
3. Start both Vite app and mail server with `npm run dev:all`.

## AI Assistant Setup (Optional Cloud AI)

- The app includes an AI Assistant page for all signed-in accounts.
- It works in two modes:
  - Cloud AI mode through backend `/api/chat` if LLM credentials are provided.
  - Local smart fallback mode when cloud key is missing.
- Assistant UX includes:
  - streaming-style answer rendering
  - role-aware guidance (admin/government/general)
  - project file citations shown under assistant messages

Cloud provider setup now supports auto failover.

Use in `.env`:

- `LLM_PROVIDER=auto`
- `LLM_GEMINI_API_KEY=...` (optional)
- `LLM_OPENAI_API_KEY=...` (recommended fallback if Gemini quota is limited)

If Gemini quota is exhausted, assistant automatically tries OpenAI when `LLM_OPENAI_API_KEY` is configured.

Then run:

- `npm run dev:all`

Quick verification:

- Open `http://localhost:8787/api/chat-health`
- If `configured` is `true`, at least one cloud provider is ready.
- Check `providers.gemini.configured` and `providers.openai.configured` to see which provider is available.

## Automatic Email Rules (All Risk Areas)

- Trigger source: automatic from area risk updates in the data store (`updateAreaRisk`).
- Scope: all areas where risk is `moderate` or `high`.
- `moderate`: emails go to general users of that area.
- `high`: emails go to general users plus government users/assigned officers for that area.
- Automatic resend behavior: while risk persists, system re-checks every minute and sends once per 5-minute window.
- Manual send: Admin Dashboard includes `Send Risk Area Mail Manually` button.
- Every sent email (automatic/manual) is recorded with delivery status and error info in Admin Dashboard `Email Dispatch Records`.
- Duplicate prevention key format for automatic flow: `areaId:riskLevel:recipientEmail:timeWindow`.
