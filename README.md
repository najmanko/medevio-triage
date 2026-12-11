# Triage (Medevio)

AI-assisted queue for patient requests in [Medevio](https://medevio.cz)—built for clinic staff (physicians and nurses). Deployed on **Vercel** with zero-config Next.js.

## What it does and who it is for

Clinics handle dozens of inbound patient messages every day. **Triage** pulls active requests into a single prioritized queue, surfaces AI-generated summaries (including possible red flags), and suggests a reply draft in Czech for staff to review. **No message is sent without explicit human confirmation**—the UI is human-in-the-loop by design.

The product UI remains in Czech; this README is for engineers and reviewers.

## Architecture and Clean Code

Layered design with **dependency inversion**: the UI and API route handlers depend on application ports; concrete adapters are wired in one composition root.

```
src/
  domain/              # Domain models, triage Zod schema, domain errors
  application/
    ports/             # MedevioGateway, TriageAnalyzer, cache, demo store
    services/          # RequestQueueService, TriageAnalysisService, sorting
  infrastructure/
    medevio/           # Live HTTP client + demo implementation of the same port
    analysis/          # Heuristic and LLM analyzers (AI SDK + Gateway)
    persistence/       # In-memory demo store / analysis cache (swappable)
    config/            # Env loading, LLM backend selection
  composition/         # createApplication() — composition root
  app/ + components/   # Next.js UI and thin API routes
```

Principles:

- **Single responsibility:** HTTP transport, demo logic, and triage analysis are separate.
- **Ports:** `MedevioGateway`, `DemoRequestStorePort`, `TriageAnalyzerPort`, `AnalysisCachePort`.
- **Composition root:** `getApplication()` in `composition/create-application.ts`.
- **Deterministic fallback:** heuristic analysis always available; LLM used only when configured.

### Design

Visual tokens live in `src/styles/medevio-tokens.css` and are wired into Tailwind/shadcn via `globals.css`. Components use semantic variables only (no scattered hex in feature code).

Tokens were sampled from **public** Medevio pages (curl of HTML + linked CSS), not from private app repos:

- [medevio.cz](https://www.medevio.cz) — marketing palette (mint accent `#5cd7b9`, page grey `#f8f8f8`, text `#212139`)
- [my.medevio.dev](https://my.medevio.dev) — product UI (`LegacyUI` / `main` bundles): primary buttons `#07a996`, focus/caret `#3f51b5`, page `#f6f7fa`, borders `#e2e6ed`, body text `#3c3c4b` / muted `#64647d`, Inter + Montserrat
- [developers.medevio.cz](https://developers.medevio.cz) — Scalar API docs only; no separate extension UI kit (we align with the clinic web app look)

The header shows the product name **Triage** with a neutral icon—no Medevio logo and no claim of an official Medevio product.

### AI backends

Priority: `OPENAI_API_KEY` → `ANTHROPIC_API_KEY` → **Vercel AI Gateway** (`AI_GATEWAY_API_KEY` locally, OIDC on Vercel) → heuristic fallback.

### Demo vs live Medevio

| Mode | Condition | Behavior |
|------|-----------|----------|
| **Demo** | `MEDEVIO_API_KEY` unset | `DemoMedevioGateway` with fictional Czech scenarios; state in `InMemoryDemoRequestStore` (implement `DemoRequestStorePort` to persist elsewhere). |
| **Live** | `MEDEVIO_API_KEY` set | `LiveMedevioGateway` calls the Medevio external API for the configured clinic. |

`MEDEVIO_API_BASE` and `MEDEVIO_CLINIC_SLUG` target the clinic API root (sensible dev defaults exist in code).

## Local setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

```bash
pnpm test
pnpm build
```

Open the app at `http://localhost:3000`. Optional `APP_PASSWORD` enables a simple shared-password gate (see env table).

## Environment variables

| Variable | Description |
|----------|-------------|
| `MEDEVIO_API_KEY` | Bearer token for Medevio; omit for demo mode |
| `MEDEVIO_API_BASE` | Clinic API base URL |
| `MEDEVIO_CLINIC_SLUG` | Clinic slug segment |
| `APP_PASSWORD` | Optional access gate; empty = open |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway key for local dev; on Vercel, OIDC is used when available |
| `AI_MODEL` | Model id; default `google/gemini-2.5-flash` |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | Optional; take precedence over the gateway when set |

Medevio and AI secrets are server-only (Route Handlers).

## Deploy on Vercel

1. Import this repository in Vercel (e.g. personal account).
2. Set environment variables in the project dashboard (`MEDEVIO_API_KEY`, optional `APP_PASSWORD`, gateway or vendor AI keys as needed).
3. Deploy from `main` or use a PR preview deployment.

No Wrangler, OpenNext, or KV configuration is required.

## Launch URL (`/launch`)

Entry point for future Medevio-signed deep links. Public route (no app password).

- `GET /launch?patientRequestId=<uuid>` redirects to `/` with `?request=<uuid>` so the triage UI opens on that request.

Example: `https://your-app.vercel.app/launch?patientRequestId=550e8400-e29b-41d4-a716-446655440000`

## Security notes

- Human-in-the-loop for outbound messages and resolve actions.
- Medevio credentials never exposed to the browser.
- Demo patient data is fictional.

## References

- [Medevio API](https://developers.medevio.cz/medevio-api)
- [Vercel AI Gateway](https://vercel.com/docs/ai-gateway)