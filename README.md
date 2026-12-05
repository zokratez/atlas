# Atlas

Atlas is a reusable marketing-agent layer for Hermes Agent. It turns one Hermes instance into a disciplined marketing operator that can learn a brand, follow channel doctrine, compile that doctrine into executable skills, and keep what it learns in a human-readable vault.

The same repo also includes:

- **Mission Control** (`apps/mission-control`) — a Next.js operator app for today, queue, calendar, experiments, feed, costs, trends, and a public demo landing.
- **Workers** (`workers`) — TypeScript jobs for scouting, analysis, copy, dispatch, production, and result collection.
- **Supabase** schema and migrations under `supabase/`.

The first brand profile is Huh?, a Spanish-learning app focused on the moment learners know the words but freeze in real conversation. The same vault structure is scaffolded for PACO, La Seule Plume, and ooabi.

Atlas also has a cross-product Growth R&D layer. This is where sources, competitor examples, customer language, and tactics can be proof-checked before they become experiments.

Atlas may analyze and recommend. It may not run autonomous scraping, spend money, or post without an explicit human yes.

## What Atlas is

Atlas is not a new agent framework. It is the layer above Hermes, plus the operator app and workers that sit on the same doctrine:

- A knowledge plane for strategy, brand voice, playbooks, and doctrine (`vault/`).
- An execution plane that compiles selected vault knowledge into Hermes skills, and a worker plane that runs jobs against Supabase.
- A memory plane for learning logs, Hermes memory, and Mission Control records.

```text
                 Human review
                      |
                      v
+------------------------------------------------+
|                Atlas vault                     |
| doctrine | brands | playbooks | learning log   |
+-----------------------+------------------------+
                        |
                        | compile/sync
                        v
+------------------------------------------------+
|     Hermes skills     |  Mission Control +     |
|     and workers       |  Supabase records      |
+-----------------------+------------------------+
```

## Stack

- Markdown vault and Hermes skills, synced with shell scripts
- Docker Compose for the local Hermes container
- Next.js and TypeScript for Mission Control
- Node/TypeScript workers
- Supabase

## Status

Public and in active use as an operator workspace. Brand doctrine for Huh? is the most complete. Posting, spend, and schedulers stay human-gated. A Mission Control preview is at [atlas-mission-control-mu.vercel.app](https://atlas-mission-control-mu.vercel.app).

## Repository layout

```text
atlas/
|-- docker-compose.yml
|-- vault/
|-- skills/
|-- apps/mission-control/
|-- workers/
|-- supabase/
|-- scripts/
`-- docs/
```

## Safety

This repo is intended to be public. It excludes local Hermes data, `.env` files, private keys, auth profiles, and secret-bearing config. Before every commit, run:

```bash
scripts/verify-no-secrets.sh
```

## Quick start

### Vault and Hermes

```bash
scripts/verify-no-secrets.sh
docker compose up -d
scripts/sync-skills.sh
```

See [docs/HOW-TO-RUN.md](docs/HOW-TO-RUN.md) for the operator workflow and [docs/LOOP-OPERATING-MANUAL.md](docs/LOOP-OPERATING-MANUAL.md) for the controlled loop and Telegram intake workflow.

### Mission Control

```bash
cd apps/mission-control
cp .env.example .env.local
# fill in the variable names listed below; do not commit values
npm install
npm run dev
```

Environment variable names:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ALLOWED_EMAILS`

### Workers

```bash
cd workers
cp .env.example .env
# fill in the variable names listed below; do not commit values
npm install
npm run build
```

Environment variable names (not every worker needs every variable):

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ANTHROPIC_API_KEY`
- `XAI_API_KEY`
- `ATLAS_WORKER_CONFIG`
- `GSC_SITE_URL`
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `GOOGLE_PRIVATE_KEY`
- `REVENUECAT_API_KEY`
- `REVENUECAT_PROJECT_ID`
- `IG_GRAPH_ACCESS_TOKEN`
- `IG_USER_ID`
- `IG_TOKEN_EXPIRES_AT`
- `RESEND_API_KEY`
- `PUBLIC_DEMO_EMAIL_FROM`
- `PUBLIC_DEMO_BASE_URL`

## Growth R&D quick use

1. Paste a source-like message into the Hermes dashboard or Telegram:
   `Atlas intake. Source: <link or text>. Use atlas-growth-rd.`
2. Atlas saves it into `vault/05-intake/` before analysis.
3. Hermes analyzes the saved file and should append the result under `## Atlas Analysis`.
4. File the result into opportunities, experiments, validated patterns, or the swipe file.

Fast clipboard capture:

```bash
scripts/intake-source.sh "Source title" "https://source-url-if-any"
```

For dropped files:

```bash
scripts/process-intake-drop.sh /path/to/file "Source title" "https://source-url-if-any"
```
