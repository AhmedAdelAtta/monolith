# MONOLITH

![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-88CE02?logo=gsap&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)
![Lenis](https://img.shields.io/badge/Lenis-333333)
![Node.js 24](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle%20ORM-C5F74F?logo=drizzle&logoColor=black)

MONOLITH is a fictional architecture studio with an animated public website and a self-hosted content dashboard. The project pairs architectural photography and typography with a CMS for managing projects, images, and site content.

![MONOLITH homepage with oversized typography and architectural photography](docs/screenshots/home-desktop-1.png)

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

Setup applies the SQLite migrations and creates the local demo administrator. On a fresh database, it also imports six images, publishes four starter projects, and seeds the website content. Run the apps locally to try the demo without a hosted service or external account.

| App               | Address                                                             |
| ----------------- | ------------------------------------------------------------------- |
| Public website    | [localhost:5173](http://localhost:5173/)                            |
| Content dashboard | [localhost:5174](http://localhost:5174/)                            |
| API health check  | [localhost:3000/api/v1/health](http://localhost:3000/api/v1/health) |

## Dashboard guide

### Local demo login

Open the [dashboard sign-in page](http://localhost:5174/login) after running `npm run setup` and starting `npm run dev`.

| Field    | Value                 |
| -------- | --------------------- |
| Email    | `admin@monolith.test` |
| Password | `MonolithDemo123!`    |

These credentials are for the seeded local demo. Production uses a separately configured administrator.

### Publish a project

1. Create or edit the project’s category under **Categories**.
2. Upload a cover and any gallery images under **Media library**. Add alt text that describes each image.
3. Open **Projects** and create or edit a project. Choose its category, add a description, and assign a cover. Add gallery images if needed.
4. Set the publication status to **Published**, then save. Open the [public archive](http://localhost:5173/projects) and check the project card and case study. Mark a published project as **Featured** to include it in the homepage’s Selected Works. Switch it to **Draft** to take it off the public site.

### Edit the public website

| Dashboard section                        | What you can edit                                                                        |
| ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Homepage**                             | Hero, manifesto, Selected Works heading, philosophy, studio preview, and calls to action |
| **Studio**                               | Studio introduction, images, principles, statistics, and team                            |
| **Contact**                              | Email, phone, address, office hours, social links, and the page image                    |
| **Navigation**, **Branding**, **Footer** | Menu links, site name, tagline, logo, favicon, and footer details                        |
| **SEO settings**                         | Page titles, descriptions, social images, and indexing settings                          |

Try a quick edit under **Branding**. Change the tagline, save, then refresh the [public homepage](http://localhost:5173/) to confirm the update.

### Manage images and local data

Select an image in **Media library** to edit its alt text, see where it is used, or replace the image while keeping its references. To delete an image in use, remove it from the projects and website sections that reference it first.

SQLite data and processed uploads live under `server/storage/` by default. A fresh clone gets the starter content through `npm run setup`. Edits you make in your local dashboard are stored in your local database.

## Screenshots

### Project archive

![MONOLITH project archive in grid view with category filters](docs/screenshots/archive-desktop-1.png)

### Project case study

![The Void case study with its architectural hero image](docs/screenshots/case-study-desktop-1.png)

### Media Library

![The MONOLITH dashboard with starter media and the image inspector open](docs/screenshots/admin-media-desktop-1.png)

### Studio on mobile

<img src="docs/screenshots/studio-mobile-1.png" alt="The responsive MONOLITH Studio page on mobile" width="320">

## Stack

| Area            | Tools                                       |
| --------------- | ------------------------------------------- |
| Public site     | React, TypeScript, Vite, React Router       |
| Motion          | GSAP, ScrollTrigger, Flip, Three.js, Lenis  |
| Dashboard       | React, TanStack Query, React Hook Form, Zod |
| API and content | Express, SQLite, Drizzle ORM, Sharp         |

The public site lives in `src/`. The dashboard and API are npm workspaces in `admin/` and `server/`.

## Verification

```bash
npm run lint
npm test
npm run build
```

`npm test` runs the server tests for the database, API, authentication, content, and media. `npm run build` builds the public website, API, and dashboard.
