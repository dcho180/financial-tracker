# AI-Powered Financial Tracker

A full-stack financial tracking application that pulls real transaction data, stores it in a database, and uses AI to categorize spending and generate plain-English insights.

## What it does
- Pulls sandbox transaction data from the Plaid API
- Stores transactions in a PostgreSQL database (Supabase)
- Uses Claude (Anthropic) to automatically categorize transactions by merchant name
- Generates a plain-English AI spending summary
- Displays transactions and AI insights in a React frontend

## Tech stack
- **Backend:** Node.js, JavaScript
- **Database:** Supabase (PostgreSQL)
- **APIs:** Plaid (financial data), Anthropic Claude (AI categorization)
- **Frontend:** React, Vite

## Technical decisions
1. **AI categorization over Plaid's native categories** — Plaid's sandbox returns sparse category data, so I used an LLM to categorize transactions by merchant name instead
2. **Supabase for storage** — chose hosted Postgres over local SQLite to work with a real cloud database and practice production-like SQL
3. **Summary stored in database** — the AI spending summary is generated server-side and stored in Supabase rather than called from the frontend, avoiding CORS issues and keeping the API key secure

## What I learned
- How to authenticate to and consume a financial API (multi-step OAuth-style token flow)
- How to design a database schema and write SQL queries (GROUP BY, SUM, DATE_TRUNC)
- How to integrate an LLM API and structure prompts for consistent structured output
- How a full-stack data pipeline connects end to end: API → Node → database → frontend