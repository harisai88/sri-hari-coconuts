# Sri Hari Coconuts – React + Node.js + SQLite

A product catalogue website (not a shopping cart). Visitors browse products, add items to an
**enquiry list** and send it by WhatsApp or save it to your admin page.

## Stack
- **Frontend:** React 18 + Vite (`client/`)
- **Backend:** Node.js + Express (`server/index.js`)
- **Database:** SQLite file (`server/data/shop.db`, created automatically with your 14 starter products)

## Run on your computer
Needs Node.js 20 or newer.
```
npm install
npm run dev        # website on http://localhost:5173 (API on :3000)
```
Production mode: `npm run build && npm start` then open http://localhost:3000

## Admin
Open `/#/admin` (or the "Admin" link in the footer). Default password `srihari@123`.
**Before going live** copy `.env.example` to `.env` (or set environment variables on your host) and choose
`ADMIN_PASSWORD` and `SECRET`. In admin you can add, edit and delete products (name, category, items, emoji, photo link)
and read or delete the enquiries customers sent.

## Photos
Product photos: paste an image link in the admin "Photo link" box (emoji shows if empty).
Shop photo: put `shop.jpg` in `client/public/`.

## Deploy (needs a Node host, because there is a database)
**Render.com:** push this folder to GitHub, then New > Blueprint, pick the repo (uses `render.yaml`) and set `ADMIN_PASSWORD`.
The 1 GB disk keeps your database safe (disks are a paid Render feature).
**Railway / VPS:** same commands: `npm install && npm run build && npm start`; set `DB_PATH` to a persistent folder.
Important: free hosts without a persistent disk erase the SQLite file on restart. Use a disk, or move to Postgres/MongoDB.

## Do you need a database?
Only for admin editing and saving enquiries. A pure static site works without one, but then you edit code to change products.
