# CHEMUSA Web Platform

The CHEMUSA Web Platform is a student-community portal for announcements, events, member resources, and administration.

## Features

- Member dashboard for announcements, events, finance information, and shared documents.
- Executive administration pages for members, announcements, events, finance, and documents.
- Supabase authentication and row-level security for access-controlled data.
- Private document storage with audience-based access, searchable listings, signed downloads, and executive-only upload and deletion.

## Requirements

- Node.js
- pnpm
- A Supabase project with the CHEMUSA tables, row-level security policies, and private `chemusa-documents` storage bucket provisioned.

The connected Supabase project is configured with `profiles`, `announcements`, `events`, `event_registrations`, `transactions`, and `documents` tables. New profiles start as pending members. Document administration requires an executive or admin profile; users cannot grant themselves those roles.

## Local setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create a local environment file from the example:

   ```bash
   cp .env.local.example .env.local
   ```

3. Set the Supabase project URL and anon key in `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

   Never put the Supabase service-role key in a `NEXT_PUBLIC_` variable or expose it in client-side code.

4. Start the development server:

   ```bash
   pnpm dev
   ```

## Available scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js development server. |
| `pnpm build` | Create a production build. |
| `pnpm start` | Serve the production build. |
| `pnpm lint` | Run the Next.js linter. |

## Document access

The `chemusa-documents` bucket is private and limits uploads to 20 MB. The database and storage policies control access: public documents can be read by anyone, member documents require an active membership, and executive documents require an executive or admin role. Only executives and admins can upload or delete documents.
