# Triage (Medevio)

AI asistovaná fronta pacientských požadavků pro lékaře a sestry — rozšíření pro [Medevio](https://medevio.cz). Nasazení na **Vercel** (zero-config Next.js).

## Pro koho a proč

Ordinace denně řeší desítky zpráv v Medeviu. **Triage** sjednocuje aktivní požadavky do prioritní fronty, nabízí AI shrnutí s varovnými příznaky a návrh odpovědi v češtině. **Žádná zpráva se neodesílá bez potvrzení člověkem.**

## Architektura a Clean Code

Vrstvená struktura s **dependency inversion** — UI a route handlery závisí na portech, konkrétní implementace se skládají v jednom místě:

```
src/
  domain/              # typy domény, Zod schéma analýzy, doménové chyby
  application/
    ports/             # MedevioGateway, TriageAnalyzer, cache, demo store
    services/          # RequestQueueService, TriageAnalysisService, řazení
  infrastructure/
    medevio/           # Live HTTP klient + demo implementace stejného portu
    analysis/          # Heuristický a LLM analyzátor (AI SDK + Gateway)
    persistence/       # In-memory demo store / cache (vyměnitelné později)
    config/            # načtení env, výběr LLM backendu
  composition/         # createApplication() — composition root
  app/ + components/   # Next.js UI a tenké API routy
```

Principy:

- **SRP:** každá třída má jednu odpovědnost (transport HTTP ≠ demo logika ≠ analýza).
- **Otevřené porty:** `MedevioGateway`, `DemoRequestStorePort`, `TriageAnalyzerPort`, `AnalysisCachePort`.
- **Skládání závislostí:** `getApplication()` v `composition/create-application.ts`.
- **Deterministický fallback:** heuristika vždy dostupná; LLM jen při konfiguraci.

### AI

Pořadí backendu: `OPENAI_API_KEY` → `ANTHROPIC_API_KEY` → **Vercel AI Gateway** (`AI_GATEWAY_API_KEY` / OIDC na Vercelu) → heuristika.

### Demo data

Bez `MEDEVIO_API_KEY` se použije `DemoMedevioGateway` s fiktivními českými scénáři. Stav drží `InMemoryDemoRequestStore` (lze nahradit jinou implementací `DemoRequestStorePort`, např. KV/DB).

## Spuštění

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

```bash
pnpm test
pnpm build
```

Deploy: propojte repo s Vercel, nastavte env/secrety v dashboardu, push na `main` (nebo PR preview).

## Proměnné prostředí

| Proměnná | Popis |
|----------|--------|
| `MEDEVIO_API_KEY` | Bearer token; bez něj demo |
| `MEDEVIO_API_BASE` / `MEDEVIO_CLINIC_SLUG` | Klinika (dev default v kódu) |
| `APP_PASSWORD` | Volitelná brána |
| `AI_GATEWAY_API_KEY` | Lokálně; na Vercelu OIDC |
| `AI_MODEL` | Výchozí `google/gemini-2.5-flash` |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | Volitelná přednost před gateway |

## Bezpečnost

- Human-in-the-loop v UI.
- Medevio klíč pouze na serveru (Route Handlers).
- Demo data jsou fiktivní.

## Reference

- [Medevio API](https://developers.medevio.cz/medevio-api)
- [Vercel AI Gateway](https://vercel.com/docs/ai-gateway)