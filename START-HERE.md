# Teacher application source

This folder contains the teacher application website, including the latest local edits and draft-saving code. It is an independent copy of `teacher-applications`; edits here do not update that original folder automatically.

The application source, images, dependency lockfile, database migrations, build scripts, hosting configuration, and `.gitignore` are included. The family app, installed dependencies, generated builds, local databases, uploaded videos, environment secrets, and original Git history are excluded.

## Where to look

| Path | Purpose |
| --- | --- |
| `app/application.tsx` | The three-step teacher application form |
| `app/globals.css` | Application styling |
| `lib/application.ts` | Questions, field validation, and upload limits |
| `lib/draft.ts` | Saving unfinished answers in the browser |
| `app/video.tsx`, `lib/upload.ts` | Video selection and uploads |
| `app/api/apply/route.ts` | Saving applications on the server |
| `app/review/`, `app/api/review/route.ts` | Private reviewer interface and API |
| `db/`, `drizzle/` | Database schema and migrations |
| `public/` | Images and icons |
| `.openai/hosting.json` | Existing Site identity and D1/R2 bindings |

## Run locally on Windows

Install Node.js 22.13 or newer. Open PowerShell in this folder, then run:

```powershell
npm.cmd run install:ci
npm.cmd run build
```

For the local reviewer account, create the ignored development configuration:

```powershell
Set-Content -LiteralPath .dev.vars -Value 'REVIEWER_EMAIL="seedy@sites.test"'
```

For a fresh local database, apply these migrations once, in order:

```powershell
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_tiny_texas_twister.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_application_questions.sql
```

Start the application:

```powershell
npm.cmd run dev -- --hostname 127.0.0.1
```

Open the URL printed in the terminal. Visit `/review` to use the local test sign-in. Development uses local storage for D1 and R2; it does not download existing production applications or videos. See `README.md` for the full application and release notes.

## Push to your own Git repository when ready

Create an empty repository on your preferred Git host. In a terminal opened in this folder, run:

```powershell
git init -b main
git add .
git status
git commit -m "Add teacher application website"
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the example remote URL with your repository URL. The included `.gitignore` excludes dependencies, generated files, local storage, and environment files.

No repository has been initialized or pushed for this copy. The hosting configuration still identifies the existing ChatGPT Site; pushing to your own new repository stores the source, while publishing changes to the live Site is a separate step.
