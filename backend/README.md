# Tribal Rugs Gallery: backend

NestJS + PostgreSQL. It keeps the rugs, hero pictures, contact details, form messages and the admin sign-in.

## First time

1. Install Node.js 20.9 or newer (22 is best) and PostgreSQL.
2. In this folder:

```
npm install
npm run setup
```

`setup` asks for your PostgreSQL password, makes the database and its tables, puts in the 30 rugs, and asks you to choose the email and password for the admin panel.

## Every day

```
npm run dev
```

It runs on http://localhost:4000. Start the frontend too; visitors and admins only ever use the frontend's address.

## Good to know

| | |
|---|---|
| New admin, or a forgotten password | `npm run admin` |
| Uploaded pictures | `uploads/` (back this up together with the database) |
| Settings | `.env` (never share it or put it on GitHub) |
| After changing an entity | `npm run migration:generate -- src/database/migrations/Name` |

## Folders

- `src/rugs`: the inventory
- `src/images`: picture uploads. `flatten.ts` cuts a rug out of its photo and straightens it for the 3D showroom
- `src/settings`: address, phone, hours, social links
- `src/messages`: contact form, pick-up requests, jewelry sign-ups
- `src/auth`: admin sign-in
- `src/site`: the one answer the public website reads
- `src/database`: connection, table changes, first content
- `seed`: the 30 rugs the website started with

## Going live

1. On the server: `npm install`, `npm run setup`, `npm run build`, then keep `npm start` running (for example with pm2).
2. In `.env` set `COOKIE_SECURE=true` once the site has https.
3. Point the domain at the frontend (port 3000) only. Port 4000 should not be open to the internet.
