# Formbook

A potter's studio journal for documenting, reproducing, and sharing wheel-thrown forms.

Design a form in the workspace, annotate dimensions and clay body, export a composed journal page (cross-section + isometric view + rib silhouette), and save it to your personal library. The rib tool SVG is laser-cutter-ready.

**Live:** [formbook-nine.vercel.app](https://formbook-nine.vercel.app)

![Design workspace](docs/screenshots/design-1280-overview.png)

## Features

- **Design workspace** — profile editor with 130+ preset forms (bowls, mugs, cups, vases, plates, bottles, teapots, etc.) or draw your own
- **Cross-section + isometric renderers** — SVG-only, four-level stroke weight hierarchy matching industrial design studio drawing conventions
- **Composed page export** — single SVG/PNG combining isometric view, cross-section, dimension plate, and rib silhouette
- **Rib tool SVG** — extracted from the form profile, ready for laser cutting
- **Personal library** — searchable archive of all saved forms
- **Social feed** — publish entries, follow other potters, bookmark forms
- **Public profiles** — shareable portfolio of documented forms
- **Fired result photos** — multi-photo gallery attached to journal entries
- **Inquire about a piece** — email contact for public entries
- **Notifications** — web push + email (via Resend)
- **Clay body + shrinkage compensation** — dimensions adjust for drying/firing shrinkage
- **Responsive** — 375px / 768px / 1280px breakpoints

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase (auth + Postgres + storage) · Resend · resvg-js · Vercel

## Getting started

```bash
git clone https://github.com/wilburwing-art/formbook.git
cd formbook
npm install
```

Copy `.env.local.example` to `.env.local` and fill in your credentials:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NOTIFICATION_API_KEY=
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
RESEND_API_KEY=
```

Run the dev server:

```bash
npm run dev
```

## Tests

```bash
npx vitest run         # unit tests
npx playwright test    # e2e tests (requires dev server running)
```

## Screenshots

| | |
|---|---|
| ![Mobile view](docs/screenshots/critique-mobile-375.png) | ![Search](docs/screenshots/critique-search-teapot.png) |
| ![Isometric plate](docs/screenshots/critique-dark-iso-plate.png) | ![Handle panel](docs/screenshots/critique-handle-panel.png) |
