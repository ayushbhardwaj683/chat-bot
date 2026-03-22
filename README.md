# Standalone AI Chatbot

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
