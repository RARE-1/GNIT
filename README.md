# Gnit Tahc

A secure, gamified chat experience built with React, Vite, Firebase, and local browser-side encryption.

## Project Overview

`Gnit Tahc` is a real-time messaging app with:
- Firebase Authentication via Google, email/password, or anonymous sign-in
- Firestore-backed chat persistence for global room chat, connections, and direct messages
- Local symmetric encryption for sensitive chat payloads
- Self-destruct messages with burn-on-read timers
- Voice note recording and encoded audio payload support
- Credits, achievements, and a badge shop for gamified user progression

## Tech Stack

- React 19 + TypeScript
- Vite
- Firebase Auth + Firestore
- Tailwind CSS
- Lucide icons
- Local crypto helpers for end-to-end style encryption

## Setup

### Prerequisites

- Node.js installed
- Firebase project with Auth and Firestore enabled

### Install

```bash
npm install
```

### Configure

1. Copy `.env.example` to `.env`
2. Fill in your Firebase values:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_DATABASE_ID=(default)
```

### Run locally

```bash
npm run dev
```

Open the URL shown by Vite in your browser.

## Scripts

- `npm run dev` — start development server
- `npm run build` — build production assets
- `npm run preview` — preview built app locally
- `npm run clean` — remove `dist` and server build artifacts
- `npm run lint` — run TypeScript type checking

## Notes

- The app uses `src/firebase.ts` to initialize Firebase and export `auth` and `db`.
- The UI supports audio attachments, customizable badge purchases, and a live sandbox mode.
- `src/App.tsx` contains the main chat logic, achievements, and messaging workflows.

## Folder structure

- `src/` — application source
- `src/App.tsx` — main chat application UI and state
- `src/firebase.ts` — Firebase initialization and helpers
- `.env.example` — required Firebase environment variables
