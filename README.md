# hotframe

Hotfram is a Next.js car-frame storefront with a local CMS, customer accounts, shopping bags, and order requests.

## Start locally

Use Node.js 22 or newer.

```bash
npm install
npm run dev -- --port 3002
```

Open http://localhost:3002.

In another terminal, create `cms-hotfram/.env` with `PORT=3001` and start the CMS:

```bash
cd cms-hotfram
npm start
```

Open http://127.0.0.1:3001. With no `ADMIN_PASSWORD` set, the CMS is restricted to local access. Set an admin password of at least 16 characters to enable password authentication.

## Storage

The services share `data/hotfram.sqlite`. Uploaded media is stored in SQLite. A seed database supplies the default logo and fallback image on first start. Local content, customer data, backups, and environment files are excluded from Git.

For deployment, use persistent storage shared by both services, configure HTTPS and admin authentication, and back up the database. See [CMS documentation](cms-hotfram/README.md).

## Turso database

Set these server-side environment variables for both the storefront and CMS.

```env
TURSO_DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your-token
```

Use `.env.local` for Next.js and `cms-hotfram/.env` for the CMS locally. Set the same values in each deployment's environment settings. Never commit tokens or expose them through `NEXT_PUBLIC_` variables.

The adapter creates the relational schema on first access. The schema is in `cms-hotfram/schema.sql` and its bundled copy is in `cms-hotfram/schema.cjs`. Tables cover frames, highlights, media, videos, banner slides, users, sessions, bags, orders, stories and settings. The application keeps full record payloads alongside indexed columns for CMS compatibility.

Existing local records and media are not automatically uploaded. Review and explicitly approve the content to be migrated before copying it to Turso. The SQLite fallback remains available when Turso is not configured.
