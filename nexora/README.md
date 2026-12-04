# NEXORA AI — initial application scaffold

A private-owner AI workspace with a React/Vite frontend and a server-side OpenAI-compatible gateway adapter.

## Run locally

```bash
cd nexora
cp .env.example .env
npm install
npm run dev
```

The Vite dev server proxies `/api` and `/health` to the API at `localhost:8787`. Run the API separately with `npm start`.

## Production container

Build from the `nexora/` directory:

```bash
docker build -t nexora-ai .
docker run --env-file .env -p 8787:8787 nexora-ai
```

The app serves the frontend and API on the same port. Configure provider URLs and keys as deployment secrets. Never commit a real `.env` file or expose provider keys in frontend code.

## Providers

- Primary: OmniRoute, via `NEXORA_OMNIROUTE_BASE_URL` and `NEXORA_OMNIROUTE_API_KEY`.
- Optional fallback: private FreeLLMAPI deployment, via `NEXORA_FREELLMAPI_BASE_URL` and `NEXORA_FREELLMAPI_API_KEY`.

Both endpoints must implement the OpenAI-compatible `/v1/chat/completions` API. The backend attempts the fallback for primary connectivity/server failures, not for normal 4xx client/configuration errors.

## Current scope

This is the initial deployable application foundation: responsive workspace UI, chat endpoint, provider failover, health check, Docker packaging, Render Blueprint, and CI build workflow. Video/image generation, auth, durable user/project memory, file storage, background jobs, notifications, and APK packaging are not implemented yet.
