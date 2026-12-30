<p align="center">
  <a href="https://taskflow-ruddy-one.vercel.app/"><img src="docs/readme/today.webp" alt="Kairotic Day's Today page: paper letters circle the sun above a paper-cut Bangkok skyline" width="100%"></a>
</p>

# Kairotic Day

A student planner in Thai and English that opens like the morning post: today's news and the work due this week on one page, then a calendar, courses and projects behind it. Use it as a guest, or sign in to keep the web and your desktop widgets in sync.

**[Open Kairotic Day](https://taskflow-ruddy-one.vercel.app/)** · [Get the desktop widgets](https://github.com/Micosz/taskflow/releases/latest) · [Run it locally](#run-it-locally)

## What is inside

### Today

<img src="docs/readme/mail.webp" alt="Four sealed envelopes for markets, tech, politics and contests, each with a headline on the front" width="100%">

Morning news arrives in four envelopes. Open one to unfold its letter, keep scrolling for earlier mornings, and press **Make it a task** when a story has a deadline. Tasks that are overdue or due within seven days sit next to it. The sky follows the time of day.

### Overview, calendar and projects

<img src="docs/readme/overview.webp" alt="Overview page with course envelopes, the task in focus, quick entry and a month calendar" width="100%">

- **Quick entry** reads a plain sentence in either language, such as `Submit lab CS264 tomorrow 14:00` or `ส่งแลบ CS264 พรุ่งนี้บ่ายสอง`, and shows the course and date it understood before you save.
- **Calendar** colors tasks, study, activities, exams, important dates and holidays, and can filter by each.
- **Projects** draws the work of a course or project as a graph you can drag, in due-date order.
- **Todo** keeps reminders that have no date.

### Desktop widgets

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/widgets-dark.webp">
  <img src="docs/readme/widgets-light.webp" alt="Three desktop widgets, Tasks, Calendar and Todo, painted as one olive grove" width="100%">
</picture>

Tasks, Calendar and Todo on your desktop, synced with your account. The calendar shows the moon in its real phase.

| System | Download from the [latest release](https://github.com/Micosz/taskflow/releases/latest) | Install |
| --- | --- | --- |
| Windows 10/11 x64 | `…-Windows-x64.zip` | Extract, then run `Install.cmd` |
| macOS with [Übersicht](https://tracesof.net/uebersicht/) | `…-macOS.zip` | Extract, then open `Install.command` |
| Linux with Python 3.10+ | `…-Linux.tar.gz` | Extract, then run `./install.sh` |

The picture shows the Windows and portable Linux look in the current source. Version 1.2.2 and the macOS widgets still carry the app's earlier name, TaskFlow. KDE Plasma 6 gets native frosted widgets, and KDE and macOS also send deadline reminders. The Windows app is unsigned, so check it against `SHA256SUMS`. Details, updates and removal are in the [desktop guide](desktop/release/RELEASE-README.md).

On a phone, open the site and add it to the home screen. On iPhone: Safari → Share → Add to Home Screen.

## Run it locally

You need Node.js 20.9 or newer, and npm.

```bash
git clone https://github.com/Micosz/taskflow.git
cd taskflow
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Guest mode works right away, with no account, database or `.env` file.

### Turn on accounts and sync

1. Create a Supabase project and apply every file in `supabase/migrations/` in filename order.
2. Copy `.env.example` to `.env.local` and fill in the URL and publishable key.
3. Restart `npm run dev`.

The [Supabase guide](docs/supabase.md) covers the Auth and Realtime settings, which are part of keeping each account private.

| Variable | Needed | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | For accounts | Your project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | For accounts | Public browser key. Never put a secret or service-role key here |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Fallback for older Supabase projects |
| `TASKFLOW_NEWS_URL` | No | Another news source. The default is this repository's public [`news` branch](https://github.com/Micosz/taskflow/tree/news) |

### Check your changes

```bash
npm run build       # first: it also generates the route types that typecheck needs
npm run typecheck
npm run lint
npm test
```

The browser tests run against that build in guest mode, so build without the Supabase variables:

```bash
npx playwright install chromium
npm run test:browser
```

## How it is built

Kairotic Day was first called TaskFlow. The repository, web address, storage keys and install folders keep that name so saved data and installed widgets go on working.

Next.js App Router, React, TypeScript, Tailwind CSS and Motion, with Supabase for accounts, storage and live sync. The flying letters are hand-written WebGL2, and the desktop clients are Python.

| Folder | What it holds |
| --- | --- |
| `src/` | The web app and its news API |
| `supabase/migrations/` | Tables, row-level security and Realtime rules |
| `desktop/` | Windows, macOS, KDE and portable Linux widgets, plus release tooling |
| `tests/` | Vitest unit tests, and Playwright tests in `tests/browser/` |
| `docs/` | Architecture, cloud setup and design notes |
| `public/` | Icons and paper textures |

Merging to `main` deploys the website on Vercel. Publishing a GitHub release with a `v1.*` tag that matches the version in `package.json` builds the three desktop downloads and attaches them.

## Good to know

- Guest data lives only in that browser. Move it into an account before you clear browser data or reinstall.
- The website needs a connection for cloud edits. There is no offline mode or browser push notification.
- Password reset, sign-in with Google or similar, shared workspaces and recurring tasks are not built.

## Read more

- [Architecture and data models](docs/architecture.md)
- [Supabase setup, sign-in and guest import](docs/supabase.md)
- Desktop: [install and restore](desktop/release/RELEASE-README.md), [KDE](desktop/kde-widget/README.md), [macOS](desktop/macos/README.md)
- [Security policy](SECURITY.md)

Pictures use sample data. Released under the [MIT License](LICENSE).
