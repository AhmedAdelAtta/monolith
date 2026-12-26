# MONOLITH

MONOLITH is a fictional architecture studio with an animated public website and a self-hosted content dashboard. The project pairs architectural photography and typography with a CMS for managing projects, images, and site content.

![MONOLITH homepage with oversized typography and architectural photography](docs/screenshots/home-desktop.png)

## What to explore

- **Project archive** with category filters, an animated grid and list switch, and individual case studies.
- **Studio and Contact pages** with editable photography, studio principles, team profiles, and contact details.
- **Content dashboard** for publishing projects, managing categories, uploading and replacing images, and editing website copy, navigation, branding, and page metadata.
- **Motion and interaction** built with GSAP, Three.js, and Lenis, with reduced-motion support on the public site.

## Run locally

Use **Node.js 24** and npm. Clone the repository, open its root in your terminal, and run:

```bash
npm ci
npm run setup
npm run dev
```

Setup applies the SQLite migrations and creates the local demo administrator. On a fresh database, it also imports six images, publishes four starter projects, and seeds the website content. The first setup prints the demo login in your terminal. Run the apps locally to try the demo without a hosted service or external account.

| App | Address |
| --- | --- |
| Public website | [localhost:5173](http://localhost:5173/) |
| Content dashboard | [localhost:5174](http://localhost:5174/) |
| API health check | [localhost:3000/api/v1/health](http://localhost:3000/api/v1/health) |

Open **Branding** in the dashboard, change the tagline, and save. Refresh the public website to see the update. In **Projects**, changing a published project to **Draft** removes it from the public archive. SQLite data and processed uploads live under `server/storage/` by default.

## Screenshots

### Project archive

![MONOLITH project archive in grid view with category filters](docs/screenshots/archive-desktop.png)

### Project case study

![The Void case study with its architectural hero image](docs/screenshots/case-study-desktop.png)

### Media Library

![The MONOLITH dashboard with starter media and the image inspector open](docs/screenshots/admin-media-desktop.png)

### Studio on mobile

<img src="docs/screenshots/studio-mobile.png" alt="The responsive MONOLITH Studio page on mobile" width="320">

## Stack

| Area | Tools |
| --- | --- |
| Public site | React, TypeScript, Vite, React Router |
| Motion | GSAP, ScrollTrigger, Flip, Three.js, Lenis |
| Dashboard | React, TanStack Query, React Hook Form, Zod |
| API and content | Express, SQLite, Drizzle ORM, Sharp |

The public site lives in `src/`. The dashboard and API are npm workspaces in `admin/` and `server/`.

## Verification

```bash
npm run lint
npm test
npm run build
```

`npm test` runs the server tests for the database, API, authentication, content, and media. `npm run build` builds the public website, API, and dashboard.
