# Obsidian Prompt Vault

A calm, personal creative prompt library built with Vite, vanilla JavaScript, and Supabase (Auth + Postgres with Row Level Security).

## Features
- Passwordless email magic-link authentication
- Private per-user prompt library protected by Postgres Row Level Security (`own rows only`)
- Create, read, update, and delete creative prompts with categories and notes
- Calm, reduced-motion-friendly obsidian interface

## Environment Variables
Create a `.env.local` file (never committed) with:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_your_public_key_here
```

## Local Development
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```
