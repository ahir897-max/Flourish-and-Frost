# Flourish & Frost 🐾

A cake-ordering website for **Flourish & Frost**, with a real backend — not just a
front-end mockup. Built for a pink, cute-cat bakery brand.

## Stack

| Layer    | Technology |
|----------|------------|
| Frontend | Plain HTML, CSS, and JavaScript (no framework) — served as static files |
| Backend  | Node.js + [Express](https://expressjs.com/) |
| Database | [SQLite](https://www.sqlite.org/) via `better-sqlite3` — a single file, no database server to install |
| File uploads | [Multer](https://github.com/expressjs/multer) |

Everything runs from one Node process: Express serves the frontend files **and**
the `/api` routes, so there's only one app to deploy.

## Features

- **Home** — an order form (name, cake, delivery address). Submitting it creates
  a real order in the database and shows a "delivering to" card on the homepage
  that survives a page reload.
- **Gallery** — a public grid of cake photos pulled from the database. Visitors
  tap a photo to attach it to their order as their chosen design, plus a text box
  to describe colors/toppers/extra details. A **bakery staff** panel (password
  protected) lets you upload today's photos and delete old ones.
- **Contact** — saves the customer's phone number and location to their order.
- **Payment** — bKash or Cash on Delivery. Choosing bKash reveals a transaction ID
  field. "Confirm order" validates everything server-side and returns a final
  order summary.

## Project structure

```
flourish-and-frost/
├── server/
│   ├── index.js              # Express app entry point
│   ├── db.js                 # SQLite connection + table setup
│   ├── middleware/
│   │   └── requireAdmin.js   # password check for staff-only routes
│   └── routes/
│       ├── orders.js         # POST/GET/PATCH orders, confirm endpoint
│       └── gallery.js        # public GET, staff-only POST/DELETE
├── public/
│   ├── index.html
│   ├── css/style.css
│   ├── js/main.js
│   └── uploads/              # uploaded cake photos land here (gitignored)
├── .env.example
├── package.json
└── README.md
```

## Running it locally

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
cp .env.example .env
# open .env and set your own ADMIN_PASSWORD
npm start
```

Then open **http://localhost:3000**.

For auto-restart while you edit code:

```bash
npm run dev
```

## Using the bakery staff (admin) panel

Scroll to the Gallery section and click **"Bakery staff login."** Enter the
`ADMIN_PASSWORD` you set in `.env`. You can then upload a photo (with an optional
caption) or delete existing ones. The password is only checked by the server —
it's stored in the browser tab's session storage, not saved anywhere permanent.

This is a simple shared-password check, which is fine for one or two staff
members. If you later want individual staff logins, look into a library like
`express-session` with per-user accounts.

## How orders are stored

There's no user login for customers — instead, the browser remembers the ID of
the order it just created (in `localStorage`) so the homepage can show the right
delivery card after a refresh, and later steps (design, contact, payment) all
attach to that same order by ID. All order data itself lives in the SQLite
database (`data/flourish-and-frost.db`), not in the browser.

## Deploying it for real

SQLite writes to a file on disk, so pick a host with a **persistent disk**
(not a purely serverless/ephemeral one), for example:

- [Render](https://render.com) (Web Service + a small persistent disk mounted at `/data`, set `DB_PATH` accordingly)
- [Railway](https://railway.app)
- A basic VPS (DigitalOcean, etc.) running `npm start` behind a process manager like `pm2`

Whatever you choose:
1. Set the `ADMIN_PASSWORD` and `PORT` environment variables on the host.
2. Make sure `public/uploads/` and the `data/` folder are on the persistent disk.
3. Put the site behind HTTPS (most hosts do this for you automatically).

## Putting this on GitHub

```bash
git init
git add .
git commit -m "Flourish & Frost — cake ordering site"
git branch -M main
git remote add origin <your-empty-github-repo-url>
git push -u origin main
```

`.env` and `data/` are already in `.gitignore`, so your admin password and
customer orders won't be pushed to GitHub. Anyone cloning the repo follows the
"Running it locally" steps above and creates their own `.env`.

## Known limitation

`npm audit` currently flags a moderate-severity advisory in `qs` (a dependency
of Express) with no patched release yet. This app never parses complex query
strings, so it isn't exposed in practice — but run `npm audit fix` again in a
few weeks in case a fix has shipped.
