# Project memory

## Product intent & audience

- App: "Catálogo de Influenciadores" — internal tool for a team to browse/manage influencer profiles.
- Features: login screen, catalog with filters, "modelos" tab, favorites, admin panel, Instagram data sync (via Apify).
- Migrated from AI Studio; user wants to view and edit it inside Bolt.

## Brand personality & voice

- Current design reads as light and minimalist; possible "Supernova" brand red suggests playful/bold identity, pending confirmation.

## Visual design & UX direction

- Light theme: white/light-gray background, Inter font, red accent `#E30613` (likely Supernova brand color), black/red buttons and tabs.
- All styling centralized in a single style file — color/typography changes propagate app-wide easily.
- Key surfaces: login screen, filter sidebar (groups, sliders, search), catalog header (search, counter, sort), tabs, detail modal, admin panel.

## Decisions, constraints & rationale

- Visual-only work for now; **user explicitly deferred connecting the database** — no DB work until requested.
- Without DB: login screen works, catalog shows "Erro de Conexão Crítico" / empty list in preview; visual adjustments still possible.
- Instagram sync depends on an Apify API key from the original environment; optional.
- Project imported without node_modules; dependencies must be installed for preview.
- Data layer is external Supabase (from original AI Studio env): profiles, favorites, team passwords via Supabase Auth. App auto-seeds initial profiles if recreated locally.
- No rebuild needed; edits go directly into code, verified via Bolt preview.

## Open questions & assumptions

- What visual changes does the user want (colors, fonts, dark mode, spacing, etc.)?
- Should the red `#E30613` accent stay as primary color?
- Any visual reference the user likes (site, app, logo)?
- DB access questions (original Supabase URL/key vs. recreate) deferred, not resolved.
- Apify key availability unknown; sync treated as optional.
- Assumption: app is feature-complete; no structural changes requested yet.