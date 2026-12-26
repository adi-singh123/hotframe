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

## Google Sign-In

Google Sign-In uses a Google Cloud **Web application** OAuth client. Create one in the [Google Cloud Console](https://console.cloud.google.com/apis/credentials), and configure the OAuth consent screen. While the app is in testing, add the Google accounts that will test it.

Add this exact authorized redirect URI for the production storefront

    https://hotframe-seven.vercel.app/api/auth/google/callback

Set these server-side environment variables in the **storefront** Vercel project and redeploy

    GOOGLE_CLIENT_ID=your-web-client-id
    GOOGLE_CLIENT_SECRET=your-web-client-secret
    GOOGLE_REDIRECT_URI=https://hotframe-seven.vercel.app/api/auth/google/callback

For local development, add the matching localhost redirect URI in Google Cloud and set it in .env.local. The README development command uses port 3002, so use

    GOOGLE_REDIRECT_URI=http://localhost:3002/api/auth/google/callback

Keep the client secret private. Never use NEXT_PUBLIC_ for it. Google accounts are identified by their verified Google subject. An existing password account with the same email is not automatically linked.
