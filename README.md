# daymark

Daymark is a habit tracker with an Express API and a React frontend. The Render setup in `render.yaml` builds and serves both from one web service.

## Run locally

Install dependencies with `npm ci`, then run the frontend and backend in separate terminals:

```powershell
npm run dev:backend
npm run dev
```

In development, sign-in codes are printed in the backend terminal. The local SQLite database is stored under `data/`.

## Deploy to Render

1. Push this repository to GitHub without `.env`, local database files, or `dist/` build output.
2. In Render, create a **Blueprint** from the repository. Render reads `render.yaml` and creates a free web service.
3. Enter `APP_ORIGIN` as the exact HTTPS origin Render assigns to the service, for example `https://habits-project.onrender.com` (no trailing slash).
4. Enter your Resend API key and a sender address verified with Resend when prompted. The sign-in flow requires working email delivery in production; verification codes are never printed to production logs.
5. After deploy, open the service URL. The frontend and `/api` endpoints share the same origin.

The free service uses SQLite on ephemeral storage for testing. It can spin down while idle, and its local database is not durable across service restarts or redeploys. Test accounts and habits may need to be created again. For data that must persist, use a paid persistent disk or migrate to a managed database.

The server requires Node.js 22.20 or newer within major version 22. Configure the Render service's environment variables through Render, not by uploading `.env`.

Production sign-in email is sent through the Resend HTTPS API. Locally, set `RESEND_API_KEY` (or the existing `RESEND` variable) and `RESEND_FROM` if you want to configure Resend; development sign-in codes continue to print in the backend terminal.

Before pushing, remember that removing `.env` from the current Git snapshot does not remove it from earlier commits. If it ever contained real credentials, rotate them and clean the repository history before publishing it.
