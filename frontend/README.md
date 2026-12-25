# Tribal Rugs Gallery: website and admin panel

Next.js. The website and the admin panel run on the same address:

- Website: http://localhost:3000
- Admin panel: http://localhost:3000/admin

## Start

Start the backend first (see `../backend/README.md`), then in this folder:

```
npm install
npm run dev
```

If the backend is not on http://localhost:4000, copy `.env.example` to `.env` and change `BACKEND_URL`.

## Folders

- `src/app/(site)`: the website's pages and `site.css`, its whole design
- `src/app/(admin)/admin`: the admin panel
- `src/components/site`: header, footer and one file for each page
- `src/components/admin`: rug form, corner picker, menu
- `src/engine/site.js`: 3D showroom, room planner, rug list, forms
- `src/engine/rooms.js`: the rooms used by the room planner
- `public/site`: the flying carpet entrance
- `public/images`: the website's own pictures

## Going live

`npm install`, `npm run build`, then keep `npm start` running (port 3000), with the domain pointing to it.
