# ContentAI — AI Content Writing Dashboard

A full-stack AI-powered content writing and SEO dashboard built with Next.js 14, MongoDB, and Claude AI.

## Features

- **Content Generation** — Claude AI-powered article writing with tone, language, and length controls
- **AI Humanizer** — ZeroGPT detection + Claude rewriting to make content sound human
- **Keyword Research** — SEranking API integration for SEO keyword discovery
- **SEO Optimization** — Natural keyword integration with density tracking
- **Content History** — Save and manage all generated content
- **Authentication** — Email/password + Google OAuth via NextAuth.js

## Getting Started

1. Copy environment variables:
   ```bash
   cp .env.local.example .env.local
   ```

2. Fill in your API keys in `.env.local`:
   - MongoDB Atlas connection string
   - NextAuth secret (`openssl rand -base64 32`)
   - Google OAuth credentials
   - Anthropic API key
   - ZeroGPT API key
   - SEranking API key

3. Install dependencies:
   ```bash
   npm install
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000)

## Tech Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + Framer Motion
- MongoDB + Mongoose
- NextAuth.js
- Anthropic Claude API
- ZeroGPT API
- SEranking API

## Deployment

Deploy to Vercel and set all environment variables from `.env.local.example` in the Vercel dashboard. Use MongoDB Atlas (free M0 cluster) for the database.
