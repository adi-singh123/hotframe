# Hotfram CMS

Requires Node.js 22 or newer. The storefront and CMS share `data/hotfram.sqlite`. Content and uploaded images and videos are stored in SQLite, including media bytes in the `media` table. `/media/...` URLs read directly from the database.

## Local development

From `D:\hotwheels` run `npm run dev -- --port 3002` for the storefront.

From `D:\hotwheels\cms-hotfram` run `npm start` for the CMS at http://127.0.0.1:3001. With an empty `ADMIN_PASSWORD` in `.env`, the CMS is restricted to local access without a password.

Use Frames to manage names, prices, images, and highlights. Settings manages banner slides and swipe timing. Orders shows delivery details and order status.

## Storage and backups

Uploads are stored as BLOBs in SQLite. Images are compressed to WebP up to 2 MB. Videos are limited to 50 MB. Set `HOTFRAM_DB` to the same absolute database path for both processes if needed.

Migration backups are in `data/backups`. Use SQLite's backup API for consistent backups while services are running. Keep database files and backups private because they contain customer details.

For deployment, use persistent storage shared by both services, enable an admin password and HTTPS, and restrict CMS network access. Customer accounts and payments are not connected.
