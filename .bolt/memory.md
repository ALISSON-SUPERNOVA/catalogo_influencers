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
- **Demo mode implemented**: when Supabase is unreachable/unconfigured, the app skips login and opens the catalog directly with fictional seed data (names, followers, niches, prices, favorites, modelos tab, competitors). Automatically reverts to real behavior (login + real data) once DB is connected.
- Status bar intentionally shows "ERRO" to signal demo mode is active.
- Server made tolerant of missing Supabase credentials: instant DB check when no credentials configured (was blocking startup / slow responses); data routes fail softly into demo mode.
- Demo avatars use name initials, not photos (no example images fetched yet).
- Instagram sync depends on an Apify API key from the original environment; optional.
- Project imported without node_modules; dependencies installed, app runs in preview.
- Data layer is external Supabase (from original AI Studio env): profiles, favorites, team passwords via Supabase Auth. App auto-seeds initial profiles if recreated locally.

## Open questions & assumptions

- What visual changes does the user want next (colors, fonts, spacing, card style, etc.)?
- Should the red `#E30613` accent stay as primary color?
- Any visual reference the user likes (site, app, logo)?
- DB access questions (original Supabase URL/key vs. recreate) deferred, not resolved.
- Apify key availability unknown; sync treated as optional.
- Whether real photos should replace initial-based avatars in demo mode.
- Assumption: app is feature-complete; current phase is visual refinement in demo mode.