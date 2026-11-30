# CV Studio

**Build your career profile once, then generate tailored, ATS-friendly CVs and cover letters from it, with a live preview and pixel-matched PDF export.**

CV Studio is a full-stack TypeScript app for people who apply to many roles. Instead of copying and editing a Word file for every application, you keep one master **profile** (every job, project, skill and link) and assemble a CV for each role by ticking what to include and dragging it into order. Edit a job once in your profile and every CV built from it updates.

Built with React 19, Express 5, Prisma and PostgreSQL. PDFs are rendered server-side by headless Chromium from the same React components you see in the editor, so the download matches the preview exactly.

![CV editor: tick what each CV includes, reorder it, and see the live ATS preview](docs/screenshots/cv-editor.png)

---

## Screenshots

> All screenshots use a fictional sample person, "Alex Morgan".

| Career profile | Rich-text editor |
| --- | --- |
| ![Profile page with item cards, section tabs and a profile-strength meter](docs/screenshots/profile.png) | ![Job form with separate role and company fields and a formatting toolbar mixing paragraphs and bullets](docs/screenshots/rich-text-editor.png) |
| **Cover letter editor** | **CV design controls** |
| ![Tabbed cover letter editor with word count and a "fits on one page" check](docs/screenshots/cover-letter.png) | ![Design tab with template picker and styling controls](docs/screenshots/cv-design.png) |

**Templates page**: rename templates and preview each with sample content.

![Templates page with live thumbnails](docs/screenshots/templates.png)

**Exported PDF**: the ATS Professional template, rendered by headless Chromium from the same component as the preview.

<img src="docs/screenshots/cv-pdf.png" alt="First page of the exported ATS CV as a PDF" width="560">

---

## Features

### Career profiles
- One master record per person: contact details, links, summary, work experience (separate **role** and **company**), projects, achievements, skill categories, tools and education.
- Readable item cards with in-place editing, up/down reordering and a **profile-strength** meter that points to what is missing.
- **Import from another profile**: copy skills, jobs, projects, links and more from a second profile. Matching skill categories merge instead of duplicating, and items you already have are skipped.
- **Autosave** throughout, with a live "Saving… / All changes saved" indicator.

### Tailored CVs
- Create a CV from a profile; it starts with everything included.
- **Tick to include, arrows to reorder** jobs, projects, skill categories and links per CV, plus drag-and-drop section order and custom section headings.
- Per-CV **custom headline and summary**, or inherit the profile's.
- Two templates: **ATS Professional** (single column, plain text, comma-separated skills) and **Classic** (serif, small caps, skill pills). Templates can be renamed and previewed with sample content on a dedicated Templates page.
- Styling controls: accent colour, ATS-safe fonts, page size (A4 / US Letter), margins and per-element typography.
- Standalone CVs (not linked to a profile) are fully editable too.

### Rich text that stays ATS-safe
- A built-in formatting editor (bold, italic, underline, bullet lists, links) for summaries and job descriptions, mixing **paragraphs and bullet points**.
- Formatting is stored as a small markdown-like markup inside plain strings and rendered to React elements, so there is **no `innerHTML`**, no XSS surface, and the PDF still contains real, parseable text.

### Cover letters
- One clean, ATS-friendly business-letter layout: name and title header, coloured contact line, company in capitals, plain body.
- **Match a CV's colour and font** in one click so the pair looks consistent, or choose your own.
- Fill sender details from any CV without touching the letter text.
- Writing aids: live **word count** with length guidance, a **"fits on one page" check**, and **Copy as plain text** for application portals.

### Polished UX
- Minimal, responsive UI with a collapsible sidebar, an app header with breadcrumbs and back navigation, and tabbed editors with a live preview beside them.
- App-styled confirm dialogs, link dialog and toast notifications instead of browser popups.
- Paste a comma-separated list ("PHP, Laravel, MySQL") into any skill field to create tags in one go.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19 (with the React Compiler), TypeScript, React Router 7, Vite 8, SCSS, Bootstrap 5 (re-skinned), dnd-kit |
| Backend | Node.js, Express 5, Zod validation, TypeScript run with `tsx` |
| Database | PostgreSQL with Prisma ORM and versioned migrations (works with Supabase) |
| PDF rendering | Playwright driving headless Chromium; React server-side rendering of the same template components used in the preview |
| Tooling | TypeScript 6 (strict by default) with project references, ESLint (typescript-eslint, react-hooks) |

---

## Engineering highlights

- **One template, two outputs.** Each template is a React component rendered live in the browser and server-side (`renderToStaticMarkup`) into an HTML page that Chromium prints to PDF. Preview and PDF cannot drift apart.
- **Profile → CV composition model.** A profile-linked CV stores only its *selection* (ordered item IDs), layout, styling and optional overrides; its content is resolved from the profile on every read. When a profile is deleted, its CVs are frozen into standalone snapshots in a single transaction, so nothing is lost.
- **Safe rich text.** A small parser turns the stored markup into React nodes. Links are limited to `http(s)` and `mailto`, and the editor's DOM is serialised back to markup, never stored as HTML.
- **Backwards-compatible data.** Older shapes, such as skills as fixed "technical/soft" lists or job bullets as string arrays, are normalised on read, so existing records keep working without destructive migrations.
- **Reliable autosave.** A small queue sends only the latest change, never overlaps requests, debounces typing and warns before leaving with unsaved edits.
- **Validated API.** Every write goes through Zod schemas shared in shape with the TypeScript types.

---

## Getting started

### Prerequisites
- Node.js 20.19+ or 22.12+
- PostgreSQL (local, Docker or a hosted service such as Supabase)
- Google Chrome or Chromium for PDF export (or run `npx playwright install chromium`)

### Setup

```bash
git clone https://github.com/arsx9/cv-maker-app.git
cd cv-maker-app
npm install
cp .env.example .env    # then set DATABASE_URL
npx prisma migrate deploy
npm run dev
```

The app runs at <http://localhost:5173>, with the API at <http://localhost:8787>; Vite proxies `/api` to it.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | API port (default `8787`) |
| `PLAYWRIGHT_CHROME_PATH` | Optional path to a Chrome/Chromium binary for PDF export |
| `VITE_API_URL` | Optional API base URL for the frontend (default `/api`) |

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite client and the API (with reload) together |
| `npm run build` | Type-check client and server, then build the client into `dist/` |
| `npm run start:server` | Start the API; serves the built client from `dist/` when present |
| `npm run lint` | Run ESLint |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:studio` | Open Prisma Studio |

For production, run `npm run build`, apply migrations with `npx prisma migrate deploy`, then `npm run start:server`: one Node process serves both the API and the app.

> Install with dev dependencies included (`npm ci`, not `npm ci --omit=dev`): the server uses `tsx` and Playwright at runtime for PDF export.

---

## Project structure

```
prisma/                 Schema and versioned SQL migrations
server/src/index.tsx    Express API, validation and PDF rendering
src/
  app/                  Routes
  features/
    profiles/           Profile list, profile page, import-from-profile
    resumes/            CV list, profile-based CV composer, standalone editor
    coverLetters/       Cover letter list and tabbed editor
    templates/          Templates page with example previews
    shared/             App shell, editor shell, rich-text editor, dialogs, autosave
  lib/                  Types, defaults, profile resolution, rich-text markup, API client
  templates/            CV and cover-letter templates (shared by preview and PDF)
```

---

## License

[MIT](LICENSE)

## Author

Built by **Arslan Ali**: [GitHub @arsx9](https://github.com/arsx9) · [workwitharslan.com](https://workwitharslan.com)
