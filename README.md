#  AI Chatbot

This folder contains a standalone extraction of the Avijo AI chatbot as a separate frontend and backend.

## Structure

- `frontend/` - React + Vite chatbot UI
- `backend/` - Express + MongoDB chatbot API

## Frontend install

```bash
cd frontend
npm install
npm run dev
```

## Backend install

```bash
cd backend
npm install
npm run dev
```

## Required environment files

Copy:

- `frontend/.env.example` to `frontend/.env`
- `backend/.env.example` to `backend/.env`

Backend now supports these Mongo environment variable names:

- `MONGO_URI`
- `MONGO_URI_BACKUP`
- `MONGO_URL`

For deployment:

- set `FRONTEND_URL` or `CORS_ORIGIN` to your frontend origin
- set `PUBLIC_APP_URL` to the public backend URL if you want local attachment fallback URLs to be absolute

If Cloudinary is not configured, uploaded attachments are saved locally under `backend/uploads/` and served from `/uploads`.

## Main features included

- AI chat screen
- Chat history
- Sidebar spaces
- Create new space
- Delete space
- Auto-generated short space titles
- Optional attachment upload through Cloudinary

## GitHub push

```bash
git init
git add .
git commit -m "Initial standalone AI chatbot extraction"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git push -u origin main
```
