# Realtora AI

Real estate content automation platform for agents.

## What the app does

Realtora AI helps real estate professionals plan, generate, schedule, and improve social content with AI.

- Generate listing-focused posts, captions, and short-form video ideas.
- Turn prompts, templates, and listing context into publish-ready content.
- Schedule and manage content from one dashboard.
- Connect social platforms (Facebook, Instagram, TikTok; YouTube planned).
- Track engagement/performance and iterate on what works.
- Provide admin/ops views for quality, analytics, and data health.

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

## How to make this work as advanced AI agents

To make Realtora AI behave like a robust multi-agent system (instead of a single prompt-response tool), use a staged agent pipeline with strict controls:

1. **Planner Agent (Intent + Task Graph)**
   - Input: user goal (e.g., "7-day listing launch content plan").
   - Output: structured plan (channels, content types, deadlines, constraints).
   - Store plan in DB as traceable steps.

2. **Research Agent (Context Builder)**
   - Pull listing data, target audience, neighborhood/market context, and brand voice.
   - Validate data completeness before generation.
   - Emit a normalized context object for downstream agents.

3. **Content Agent (Draft Generator)**
   - Produce multiple drafts per objective (post, caption, reel script, hook variations).
   - Use prompt templates + style constraints + platform limits.
   - Return machine-readable metadata (tone, CTA type, compliance tags).

4. **Critic Agent (Quality + Compliance Guardrail)**
   - Score each draft for clarity, local relevance, policy/compliance risk, and brand fit.
   - Reject or revise low-score drafts automatically.
   - Maintain a feedback loop to improve future prompts.

5. **Scheduler Agent (Distribution Optimizer)**
   - Choose best time windows by platform and historical engagement.
   - Queue approved drafts for one-click or auto publishing.
   - Handle retries and fallbacks for API failures.

6. **Analytics Agent (Learning Loop)**
   - Compare predicted vs actual performance.
   - Identify winning hooks, CTAs, and formats.
   - Feed insights back into Planner/Content prompts for continuous improvement.

### Production requirements for advanced agents

- **State machine orchestration**: each agent stage must be explicit (`planned -> enriched -> drafted -> reviewed -> scheduled -> published -> analyzed`).
- **Observability**: log prompt version, model, inputs, outputs, scores, and failures for every stage.
- **Human-in-the-loop controls**: allow manual approve/edit before publish for sensitive workflows.
- **Tooling boundaries**: agents should call typed tools (DB/query/publish) rather than free-form actions.
- **Safety layers**: PII redaction, policy filters, rate limits, idempotency keys.
- **Evaluation harness**: offline benchmark prompts + golden outputs to track regressions.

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
