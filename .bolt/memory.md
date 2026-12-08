# Project memory

## Product intent & audience

- App: "Catálogo de Influenciadores" — internal tool for a team to browse/manage influencer profiles.
- Features: login screen, catalog with filters, "modelos" tab, favorites, admin panel, Instagram data sync (via Apify).
- Migrated from AI Studio; user wants to view and edit it inside Bolt.

## Brand personality & voice

- Not yet inferred.

## Visual design & UX direction

- Not yet inferred; app UI already exists (catalog with filters, tabs, favorites, admin panel). Observe actual styling once running.

## Decisions, constraints & rationale

- Project was imported without node_modules; dependencies must be installed to run in preview.
- Data layer is an **external Supabase** (created in original AI Studio environment): profiles, favorites, team passwords via Supabase Auth. No DB connected in current Bolt session — app shows "Erro de Conexão Crítico" with empty list until configured.
- Two paths proposed for DB: (a) user supplies original Supabase URL + service role key as env secrets, or (b) recreate schema from scratch locally — app auto-seeds initial profiles on first run.
- Instagram sync depends on an Apify API key from the original environment; optional — app works without it.
- No rebuild needed; app is complete. Edits go directly into code and are verified via Bolt preview.

## Open questions & assumptions

- Does the user still have access to the original Supabase project (URL + service role key), or should the DB be recreated from scratch? (Awaiting answer — defines the DB path.)
- Does the user have the Apify key, or is Instagram sync deferred?
- What is the first edit the user wants after the app is running?
- Assumption: app is feature-complete as imported; no structural changes requested yet.