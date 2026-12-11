# Triage (Medevio)

AI asistovaná fronta pacientských požadavků pro lékaře a sestry — rozšíření pro platformu [Medevio](https://medevio.cz).

Nasazení je určeno pro **Cloudflare Workers** (OpenNext adapter), veřejná URL typu `https://medevio-triage.<váš-subdomain>.workers.dev`.

## Pro koho a proč

Ordinace denně řeší desítky zpráv v Medeviu. **Triage** dává personálu jeden přehled: aktivní požadavky seřazené podle naléhavosti, detail s dotazníkem a chatem, AI shrnutí s varovnými příznaky a návrhem odpovědi v češtině. **Žádná zpráva se neodesílá bez explicitního potvrzení člověkem.**

## Co umí MVP

- Seznam aktivních požadavků (priorita: naléhavé / dnes / rutina)
- Detail: typ požadavku, dotazník, konverzace, další požadavky pacienta
- AI panel: shrnutí, red flags, chybějící informace, štítky, návrh odpovědi
- Odeslání upravené odpovědi (POST message), štítky (PATCH), vyřešení požadavku
- Demo režim bez API klíče (fiktivní česká data, stav v KV `DEMO_KV`) + živá data klíčem
- Jednoduché heslo (`APP_PASSWORD`) nebo otevřený přístup
- Route `/launch` pro budoucí Medevio launch (`patientRequestId` deep-link)

## Architektura

```
Next.js (App Router) na Cloudflare Workers (@opennextjs/cloudflare)
├── UI (česky) ──► Route Handlers /api/*
├── Medevio klient (server-only) ──► api.medevio.dev | demo + KV
└── AI SDK ──► Workers AI binding (primárně) | OpenAI/Anthropic (volitelně) | heuristika
```

- Medevio API klíč **nikdy** neopouští server (Wrangler secret).
- Demo zápisy a cache analýz: **KV** `DEMO_KV`, s fallbackem do paměti při lokálních testech bez KV.

## Lokální vývoj

```bash
pnpm install
cp .env.example .env.local      # volitelně pro `next dev`
cp .dev.vars.example .dev.vars  # volitelně pro Workers preview / dev bindings
pnpm dev
```

Unit testy a Next build:

```bash
pnpm test
pnpm build
```

**Workers preview** (stejné runtime jako produkce):

```bash
pnpm preview
```

Otevřete URL, kterou vypíše Wrangler (obvykle `http://127.0.0.1:8787`).

Bez Cloudflare přihlášení lze po buildu použít čistě lokální simulaci bindingů:

```bash
pnpm exec opennextjs-cloudflare build
pnpm wrangler dev --local --port 8787
```

## Nasazení na Cloudflare (Jozef)

1. `pnpm install`
2. `npx wrangler login`
3. Vytvořte KV namespace a doplňte ID do `wrangler.jsonc`:
   ```bash
   npx wrangler kv namespace create DEMO_KV
   npx wrangler kv namespace create DEMO_KV --preview
   ```
   Nahraďte `id` / `preview_id` u bindingu `DEMO_KV` v `wrangler.jsonc`.
4. (Volitelně) Upravte `vars` v `wrangler.jsonc` (`MEDEVIO_API_BASE`, `AI_MODEL`).
5. Nastavte secrety:
   ```bash
   npx wrangler secret put MEDEVIO_API_KEY
   npx wrangler secret put APP_PASSWORD   # volitelné
   npx wrangler secret put OPENAI_API_KEY   # volitelně místo Workers AI
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
6. Deploy:
   ```bash
   pnpm deploy
   ```

Worker se jmenuje **`medevio-triage`** (`wrangler.jsonc`). Po deployi: `https://medevio-triage.<account-subdomain>.workers.dev`.

Typy bindingů po změně Wrangler configu: `pnpm cf-typegen`.

## Proměnné prostředí

| Proměnná | Kde | Popis |
|----------|-----|--------|
| `MEDEVIO_API_BASE` | `wrangler.jsonc` vars / `.dev.vars` | Base URL kliniky |
| `MEDEVIO_CLINIC_SLUG` | vars | Slug kliniky |
| `MEDEVIO_API_KEY` | **secret** | Bez klíče = demo data |
| `APP_PASSWORD` | secret | Sdílené heslo; prázdné = bez brány |
| `AI_MODEL` | vars | Výchozí `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | secret | Volitelná náhrada Workers AI |

## Bezpečnost

- Human-in-the-loop v UI.
- Klíče pouze na serveru (Workers secrets).
- Demo data jsou fiktivní.

## Reference

- [Medevio API](https://developers.medevio.cz/medevio-api)
- [OpenNext na Cloudflare](https://opennext.js.org/cloudflare)
- [Workers AI + AI SDK](https://developers.cloudflare.com/workers-ai/configuration/ai-sdk/)