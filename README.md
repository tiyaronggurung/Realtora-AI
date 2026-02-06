# Realtora AI

Real estate content automation platform for agents.

## Tech Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS + shadcn/ui
- Supabase (Auth, Database, Edge Functions)

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

## Run

Common local commands:

```bash
# Start development server
npm run dev

# Create production build
npm run build

# Preview production build locally
npm run preview
```

## Project Structure

```
src/
├── components/     # React components
├── hooks/          # Custom React hooks
├── pages/          # Route pages
├── contexts/       # React contexts
├── lib/            # Utility functions
└── integrations/   # Third-party integrations

supabase/
└── functions/      # Edge functions (Deno)
```

## Environment Variables

Required environment variables are configured in the deployment environment.

## Deployment

Build and deploy to your preferred hosting platform:

```bash
npm run build
```
