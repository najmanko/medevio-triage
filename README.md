# Triage (Medevio)

AI asistovaná fronta pacientských požadavků pro lékaře a sestry — rozšíření pro platformu [Medevio](https://medevio.cz).

## Pro koho a proč

Ordinace denně řeší desítky zpráv v Medeviu. **Triage** dává personálu jeden přehled: aktivní požadavky seřazené podle naléhavosti, detail s dotazníkem a chatem, AI shrnutí s varovnými příznaky a návrhem odpovědi v češtině. **Žádná zpráva se neodesílá bez explicitního potvrzení člověkem.**

## Co umí MVP

- Seznam aktivních požadavků (priorita: naléhavé / dnes / rutina)
- Detail: typ požadavku, dotazník, konverzace, další požadavky pacienta
- AI panel: shrnutí, red flags, chybějící informace, štítky, návrh odpovědi
- Odeslání upravené odpovědi (POST message), štítky (PATCH), vyřešení požadavku
- Demo režim bez API klíče (fiktivní česká data) + přepnutí na živá data klíčem
- Jednoduché heslo (`APP_PASSWORD`) nebo otevřený přístup
- Route `/launch` pro budoucí Medevio launch (deep-link `?patientRequestId=`)

## Architektura

```
Next.js (App Router)
├── UI (česky, shadcn/ui) ── fetch ──► Route Handlers /api/*
├── Medevio klient (server-only) ──► api.medevio.dev | mock store
└── Vercel AI SDK + Gateway ──► strukturovaná analýza (Zod) + cache
```

- Medevio API klíč **nikdy** neopouští server.
- Bez `MEDEVIO_API_KEY` běží **demo** s in-memory zápisem (odeslání, štítky, resolve).
- Bez AI klíče se použije **deterministická heuristika** (red flags v češtině).

## Spuštění lokálně

```bash
pnpm install
cp .env.example .env.local   # volitelné
pnpm dev
```

Otevřete [http://localhost:3000](http://localhost:3000).

```bash
pnpm test      # unit testy klienta / řazení
pnpm build     # produkční build
```

## Proměnné prostředí

| Proměnná | Popis |
|----------|--------|
| `MEDEVIO_API_BASE` | Base URL (výchozí dev klinika `connect-test-jozef-najman`) |
| `MEDEVIO_CLINIC_SLUG` | Slug kliniky, pokud není v base URL |
| `MEDEVIO_API_KEY` | Bearer token — při absenci **demo data** |
| `APP_PASSWORD` | Sdílené heslo; prázdné = bez brány |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway (na Vercelu OIDC) |
| `AI_MODEL` | Výchozí `google/gemini-2.5-flash` |

## Přechod z demo na živá data

1. Získejte API klíč v Medeviu (Propojky → Správa API klíčů) s právy čtení/zápis pro ústřednu / požadavky.
2. Nastavte `MEDEVIO_API_KEY` a případně `MEDEVIO_API_BASE` / `MEDEVIO_CLINIC_SLUG`.
3. Nasazení na Vercel — badge v UI se změní na **Živá data kliniky**.

## Bezpečnost

- Human-in-the-loop: UI explicitně upozorňuje, že AI jen doporučuje.
- Klíče pouze na serveru (Route Handlers).
- Demo data jsou fiktivní, bez reálných osobních údajů.

## Reference API

- [Medevio API](https://developers.medevio.cz/medevio-api)
- [OAuth rozšíření](https://developers.medevio.cz/guides/medevio-extensions/using-oauth-2.0-to-access-the-medevio-api-from-a-clinic-extension)