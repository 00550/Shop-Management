# Deploying Billing Desk (free tier)

## 0. Security first
Your old `.env` / `atlas-credentials.env` were in the zip you shared. In MongoDB Atlas
change the database user's password, and use a NEW `JWT_SECRET` (Render can generate one).

## 1. Database - MongoDB Atlas
1. Create a free M0 cluster, then Database Access -> add a user (read/write on `billingdesk`).
2. Network Access -> add `0.0.0.0/0` (Render has no fixed IP).
3. Connect -> Drivers -> copy the `mongodb+srv://...` string and add `/billingdesk` before the `?`.

## 2. Backend - Render
1. Push this folder to GitHub (the `.env` files are git-ignored).
2. Render -> New -> Blueprint (reads `render.yaml`) or New Web Service: root dir `backend`,
   build `npm install`, start `npm start`.
3. Set env vars: `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `ALLOWED_ORIGINS` (step 4).
4. Check `https://YOUR-API.onrender.com/health` returns `{"status":"ok"}`.

## 3. Frontend - Netlify (or Vercel / GitHub Pages)
1. Edit `frontend/config.js`: replace `https://YOUR-BACKEND.onrender.com` with your Render URL.
2. Netlify -> Add site -> import from Git, publish directory `frontend`, no build command.

## 4. Connect them
Set `ALLOWED_ORIGINS` on Render to your frontend URL (no trailing slash), e.g.
`https://billingdesk.netlify.app`. Comma-separate multiple URLs. Redeploy.

## Notes
- Free Render services sleep after ~15 min idle; the first request takes ~30-60s.
- Bills use MongoDB transactions, which need a replica set. Atlas has one; plain local `mongod` does not.
