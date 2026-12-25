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

## Going live (Ubuntu, Nginx, PM2)

One domain: Nginx sends `/api/` and `/uploads/` to this backend and everything else to the frontend.

```
sudo -u postgres createuser -P rugs_app
sudo -u postgres createdb -O rugs_app tribal_rugs

cd backend
npm ci --include=dev
npm run setup          # website address: https://..., backend port: 4110
npm run build
pm2 start dist/main.js --name rugs-backend --cwd "$PWD"

cd ../frontend
echo "BACKEND_URL=http://127.0.0.1:4110" > .env
npm ci --include=dev
npm run build
pm2 start node_modules/next/dist/bin/next --name rugs-frontend --cwd "$PWD" -- start -H 127.0.0.1 -p 3110
pm2 save
```

```nginx
server {
    listen 80;
    server_name rugs.example.com;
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

No slash after the port in `proxy_pass`: the backend expects the full path, `/api` included.

- Table changes run by themselves each time the backend starts.
- Run one copy of the backend (PM2 fork mode, not cluster).
- Back up the database and the `uploads` folder. Neither is on GitHub.
