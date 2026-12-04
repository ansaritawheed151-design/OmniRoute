# NEXORA integration notes — OmniRoute

This branch is reserved for NEXORA integration work. The upstream OmniRoute project remains unchanged on `release/v3.8.55`.

## Intended role

OmniRoute is the primary OpenAI-compatible model gateway for NEXORA. NEXORA should call it from server-side code only; browser clients must never receive provider credentials or the gateway's admin credentials.

## Runtime contract

- Default dashboard/API port in the upstream Docker configuration: `20128`.
- The upstream package exposes an OpenAI-compatible API; configure NEXORA's server-side provider adapter with the deployed base URL and a dedicated gateway API key.
- Use persistent storage for the gateway's SQLite data directory.
- Configure strong, unique values for `JWT_SECRET`, `API_KEY_SECRET`, and `INITIAL_PASSWORD` before first start. Generate secrets at deployment time; do not commit them.
- Keep the dashboard private or behind authenticated access. Do not publish admin ports directly to the public internet.

## NEXORA environment contract

Set these only in the deployment platform's secret manager:

- `NEXORA_OMNIROUTE_BASE_URL` — private URL reachable from the NEXORA backend.
- `NEXORA_OMNIROUTE_API_KEY` — dedicated gateway key.
- `NEXORA_AI_PRIMARY=omniroute`.

Never place provider keys, gateway keys, or passwords in frontend variables, source control, logs, or client-visible configuration.

## Deployment gate

Before enabling production traffic, verify gateway health, authenticated `/v1/models`, one non-streaming chat request, one streaming request, rate-limit handling, and restart persistence. Do not claim deployment until those checks pass.
