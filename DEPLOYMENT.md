# Deploy Apex Velocity

This checkout is prepared for a split deployment. No public site, hosted database or provider account has been provisioned. Replace every example domain before publishing. Deploy the same Git revision on both services.

## Architecture and requirements

| Component | Configuration |
| --- | --- |
| Frontend | Vercel, repository root, Node 24, Vite + React + Babylon.js. Build with `npm run build`, publish `apps/client/dist`. |
| Multiplayer and rankings | Railway, repository root, Dockerfile, one long-running Node 24 process. Express and Colyseus share the assigned HTTP port. |
| Persistent data | One writable Railway volume mounted at `/data`. SQLite through node:sqlite. No separate database service. |
| Optional | Custom domains and separate staging projects. Neither Supabase nor object storage is required. |
| Local tools | Git, Node 24, npm, Chrome for Playwright. Blender is only needed to regenerate models. |

Vercel serves HTTPS game files and rewrites /join/:code to the app. Railway terminates TLS and forwards HTTP and WebSocket upgrades to the same server. The client derives WSS from the HTTPS API origin. Servers listen on plain HTTP behind the hosting proxy. Never place the persistent server in a Vercel function. The single-process room registry and volume are not designed for replicas or scale-to-zero.

## 1. Prepare GitHub

1. Use the repository [aletiharshit/apex-velocity](https://github.com/aletiharshit/apex-velocity). The inspected branch was `circuits-racing`. Check `git remote -v`, `git branch --show-current` and `git status --short`.
2. Run the checks below in a clean checkout from the repository root. Include all folders under apps, packages, tools and tests, the lockfile, tsconfig, documentation, dotfiles and deployment files. Some changes in the working tree predate this deployment task. Review them before publishing. Preserve all model, texture, circuit and attribution files. Do not publish external reference screenshots, credentials or development databases.
3. Stage reviewed files, inspect the staged list and push a review branch. For this workspace the following commands assume the existing origin and a new branch name.

```sh
git switch -c release/production
git add apps packages tests tools package.json package-lock.json tsconfig.json Dockerfile railway.json vercel.json .dockerignore .vercelignore .gitignore .env.example "*.md"
git diff --cached --check
git diff --cached --stat
git commit -m "Prepare Apex Velocity for Vercel and Railway"
git push -u origin release/production
```

Merge after review or explicitly choose that branch as the production branch on both hosts. Never push an unreviewed working tree. Commit the asset licences and keep the in-game OpenStreetMap attribution visible.

## 2. Reserve domains

Create a Vercel project from the repository and choose its stable production domain. Create a Railway service from the same repository. Under Railway networking generate a public HTTPS domain that routes to the assigned PORT. If setup starts a build before the domains are known, finish configuring variables and redeploy. The production guards deliberately reject missing configuration.

Use bare origins such as `https://apex.example` and `https://race.example`. Do not add a trailing slash, credentials, a path or a query. Preview and custom domains are different origins.

## 3. Railway server and database

1. Select the repository root and the checked-in railway.json. Use the root Dockerfile. Leave build and start overrides empty. The image runs `node apps/server/server.mjs`, equivalent to `npm start`. The image includes the circuit JSON the server reads, without the browser models or frontend build.
2. Attach one persistent volume at `/data` before the first production start. Keep one replica, disable sleeping, and leave the PORT variable to Railway. Make the public endpoint target that port. Verify the volume is writable. Do not put the SQLite file under apps/client/public.
3. Set these Railway variables. The last option assumes the service sits behind a trusted proxy which appends the client IP to X-Forwarded-For. Verify this on the deployed route. Set it to 0 for direct connections.

```dotenv
NODE_ENV=production
HOST=0.0.0.0
AV_RECORDS=/data/apex.sqlite
ALLOWED_ORIGINS=https://apex.example
TRUST_PROXY=1
```

4. Multiple origins use a comma-separated list of exact HTTPS origins. Prefer a separate staging backend for previews. Do not use wildcards. Set the health check to `/health` as in railway.json. Open the public health endpoint and verify status ok and the matching protocol version. The backend root intentionally returns 404 in production.
5. Startup applies apps/server/migrations/001-records.sql idempotently, retains existing times and creates the results table. No SQL console or manual migration is needed. Existing local records stay local unless you deliberately migrate a consistent backup. Use SQLite backup tooling or stop writes and checkpoint WAL before copying, and test restoration on staging. Back up the volume before releases. Do not copy only the main file from a live WAL database.
6. Only the server writes verified laps and completed multiplayer classifications. Public reads use /api/times and /api/rooms. There is no public database endpoint, write API or privileged browser key. Stored race rows contain guest names, circuit, settings, finishing order, time and status. Determine retention, notice and deletion procedures before accepting public players. Names are self-selected. Profiles, authenticated identities, cross-device preferences and account statistics are unsupported. Personal bests and preferences remain browser-local. Supabase PostgreSQL cannot run the current synchronous SQLite adapter. Moving to it would require a new server adapter, data migration, authentication and tested row policies.

## 4. Vercel frontend

Import the same branch, Root Directory `.`, framework Other, Node 24.x. vercel.json specifies `npm ci --include=dev`, `npm run build`, output `apps/client/dist`, cache policies and the invitation rewrite. Do not set a start command. Set the production build variables below and redeploy.

```dotenv
VITE_SITE_ORIGIN=https://apex.example
VITE_API_ORIGIN=https://race.example
```

Both values are public. Never set passwords or tokens in VITE variables. The first sets the absolute sharing preview URL. The second drives REST, matchmaking, reconnection and WebSockets. An invitation always uses the current frontend origin. Give a custom domain the same origin allowlist treatment. Check that Vercel deployment protection permits intended public visitors. Changing these variables requires rebuilding the client.

Use .env.example as a reference. Vite reads root VITE variables. The server reads its process environment, not the template. Never use the sample values as live credentials or domains.

## 5. Local verification

```sh
npm ci --include=dev
npm test
npm run build
npm run smoke
npm start
```

For the combined local server leave NODE_ENV and the VITE origins unset. Visit the local server on port 2567. For split testing, set VITE_API_ORIGIN to the local HTTP backend origin and VITE_SITE_ORIGIN to the local preview origin during build. Start the server with NODE_ENV unset and ALLOWED_ORIGINS equal to the preview origin. Serve the built client with `npx vite preview apps/client --port 4173 --strictPort`. Keep the exact hostname consistent. Production requires HTTPS. Local testing needs no accounts.

## 6. Public acceptance

```sh
npm run check:site -- https://apex.example https://race.example
```

This read-only check verifies HTML, assets, invite routing, CORS, version and the configured API domain. Then use staging for the following tests, which create rooms and can save results. In PowerShell set `$env:GAME_URL='https://apex.example'` for tests/online.mjs, tests/pit.mjs, tests/sound.mjs, tests/crash.mjs, tests/rack.mjs and tests/banner.mjs. Run each with node. Set GAME_URL to the HTTPS backend for tests/authority.mjs. Use a separate staging volume to keep test results out of public rankings.

Check a phone and desktop on separate networks. Load the home page, select a circuit, start a race, steer, switch cameras, test audio after user interaction, enter a pit, install tyres and drive out. Test an invitation in a private window and confirm HTTPS requests and a successful WSS upgrade in the network panel. Race with both transmissions, reload to reconnect within 20 seconds and verify records after restarting the server. Check WebGPU on supported secure devices and WebGL 2 fallback. A browser without either graphics API cannot run the renderer. Autoplay and motion permissions vary.

## 7. Capacity, security and updates

The public folder is about 28 MB. The largest source asset is about 4.95 MB. The build is about 35 MB including a 6.85 MB main JS chunk, about 1.58 MB gzipped. Keep Vercel compression enabled. Hashed JS and CSS cache for a year. Mutable models, maps and previews cache for one hour. Circuit JSON revalidates on use. Only selected circuit data is fetched. The game chooses mobile or hero GLB and synthesizes sound locally. No R2 bucket is needed. Version filenames for incompatible model changes. Retain ASSET_LICENSES.md, public/circuits/LICENSE.md and attribution.

The server checks browser origins on requests and upgrades, caps messages at 8 KiB, enforces room permissions, accepts inputs instead of client lap submissions and limits message rates. The gateway caps matchmaking including preflights at 100 per IP per minute, upgrades at 60 and public API reads at 300. The room cap of 64 is a guardrail, not a benchmark. Origin checks do not authenticate non-browser clients. Set platform budget alerts and upstream abuse protection. Load-test with the intended race sizes before advertising capacity. Monitor health, latency, connection failures, memory, CPU, disk and outbound bandwidth. Production logs include startup, shutdown and persistence failures. Do not log tokens or invite passwords.

For updates, back up the volume, drain active races, run checks, deploy the backend and matching frontend, and repeat acceptance. A restart loses in-memory rooms. SIGTERM invokes Colyseus shutdown and closes SQLite. Roll back both Git revisions together. Restore a backup only if a migration requires it. Avoid mismatched protocol versions and cached incompatible models.

| Symptom | Check |
| --- | --- |
| Invitation opens 404 | Vercel root, rewrite and frontend origin. Invitations belong to the website. |
| Multiplayer blocked | Compare exact allowed origin, HTTPS backend, public port, WSS upgrade and frontend build variables. A 429 indicates throttling. |
| Rankings empty | Check volume mount, write errors, group filters and clean lap eligibility. Pit, assisted limiter, cut and penalty laps can be excluded. |
| Missing 3D files | Check Git inclusion and exact filename case on Linux. Confirm assets return binary data instead of HTML. |
| Stale version | Redeploy the same commit on both hosts and refresh the browser. |
| Startup fails | Check Node 24, PORT, HTTPS origins, database permissions and server logs. |

See [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json), [Railway configuration](https://docs.railway.com/config-as-code/reference), [persistent volumes](https://docs.railway.com/volumes), [Railway pricing](https://docs.railway.com/pricing/plans) and [Vercel plans](https://vercel.com/docs/plans). Check live terms before choosing a plan.
