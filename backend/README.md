# Tribal Rugs Gallery: backend

NestJS + Prisma + PostgreSQL. It keeps the rugs, hero pictures, contact details, form messages and the admin sign-in.

## On your own computer

Needs Node.js 22.12 or newer (or 20.19+) and PostgreSQL with an empty database called `tribal_rugs`.

1. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. In this folder:

```
npm install
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

It runs on http://127.0.0.1:4110. Start the frontend too; visitors and admins only ever use the frontend's address, http://localhost:3110.

## Commands

| | |
|---|---|
| `npm run build` | `prisma generate`, then builds `dist/main.js` |
| `npx prisma migrate deploy` | brings the tables up to date |
| `npx prisma db seed` | first content and admin. Safe to repeat: it never overwrites or brings back anything |
| `npm run admin:reset` | forgotten email or password: sets the admin's sign-in to `ADMIN_EMAIL` and `ADMIN_PASSWORD` |
| `npm run db:migrate -- --name what-changed` | after editing `prisma/schema.prisma`, on your own computer only |

## Folders

- `prisma`: tables (`schema.prisma`), their history (`migrations`) and the first content (`seed.ts`)
- `src/rugs`: the inventory
- `src/images`: picture uploads. `straighten.ts` finds the rug in one ordinary photo and straightens it, `compose.ts` fills in what the photo doesn't show (corners outside the picture, a paper label); both files are also in `frontend/src/lib`, keep them the same. `flatten.ts` cuts a rug out at four corners marked by hand
- `src/settings`: address, phone, hours, social links
- `src/messages`: contact form, pick-up requests, jewelry sign-ups
- `src/auth`: admin sign-in
- `src/site`: the one answer the public website reads
- `seed`: the 30 rugs the website started with
- `uploads`: pictures added in the admin panel (not on GitHub, so back it up together with the database)

## Live server (Ubuntu, Nginx, PM2)

First time, with `backend/.env` and `frontend/.env` in place:

```
cd backend
npm ci --include=dev
npx prisma migrate deploy
npx prisma db seed
npm run build
pm2 start dist/main.js --name rugs-backend --cwd "$PWD"

cd ../frontend
npm ci --include=dev
npm run build
pm2 start node_modules/next/dist/bin/next --name rugs-frontend --cwd "$PWD" -- start -H 127.0.0.1 -p 3110
pm2 save
```

Each update:

```
git pull
(cd backend && npm ci --include=dev && npx prisma migrate deploy && npm run build)
(cd frontend && npm ci --include=dev && npm run build)
pm2 restart rugs-backend rugs-frontend
```

Nginx, one domain:

```nginx
server {
    listen 80;
    server_name rugs.appalachiangrowthsolutions.com;
    client_max_body_size 30m;   # photos up to 25 MB

    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    location /api/        { proxy_pass http://127.0.0.1:4110; }
    location ^~ /uploads/ { proxy_pass http://127.0.0.1:4110; }
    location /            { proxy_pass http://127.0.0.1:3110; }
}
```

No slash after the port in `proxy_pass`: the backend expects the full path, `/api` included. Run the backend as one PM2 process (fork mode, not cluster).
