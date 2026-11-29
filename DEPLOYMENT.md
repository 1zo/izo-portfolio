# Deployment Guide: Astro + GitHub + Cloudflare Workers

## Prerequisites

1. **Cloudflare Account** - Sign up at [cloudflare.com](https://dash.cloudflare.com/sign-up)
2. **GitHub Account** - For repository hosting and CI/CD
3. **Node.js 22+** - Already installed

---

## Key Change: Workers over Pages

Cloudflare has **converged Pages into Workers**. Workers is now the primary full-stack platform with all Pages features (static assets, PR previews, git integration) plus backend capabilities. This project deploys to **Cloudflare Workers** using the `@astrojs/cloudflare` adapter.

---

## Step 1: Create Cloudflare API Token

1. Go to [Cloudflare API Tokens](https://dash.cloudflare.com/profile/api-tokens)
2. Click **Create Token**
3. Choose **Custom token** with these permissions:
   - **Account** > **Cloudflare Workers** > **Edit**
   - **Account** > **Cloudflare Workers KV Storage** > **Edit** (if using KV)
   - **Account** > **Cloudflare D1** > **Edit** (if using D1)
   - **Account** > **Cloudflare R2** > **Edit** (if using R2)
   - **Zone** > **Zone** > **Read** (optional, for custom domains)
4. Add **Account Resources**: Include your account
5. Click **Continue to summary** > **Create Token**
6. **Copy the token** - you won't see it again!

---

## Step 2: Set Up GitHub Repository

```bash
# In your project directory
cd /home/izo/Projects/izo-portfolio

# Initialize git (already done)
git add .
git commit -m "Portfolio with Astro + Cloudflare Workers"

# Create GitHub repo (use GitHub CLI or web UI)
# Option A: GitHub CLI
gh repo create izo-portfolio --public --source=. --remote=origin --push

# Option B: Manual - create at github.com/new, then:
# git remote add origin https://github.com/YOUR_USERNAME/izo-portfolio.git
# git branch -M main
# git push -u origin main
```

---

## Step 3: Configure Cloudflare Workers (Recommended: GitHub Actions)

### Option A: GitHub Actions (Automatic Deployments)

The repository includes `.github/workflows/deploy.yml` which:
- Builds on push to `main`
- Creates preview deployments for PRs
- Deploys to Workers via `wrangler deploy`

**Required GitHub Secrets:**
1. Go to your GitHub repo > **Settings** > **Secrets and variables** > **Actions**
2. Add these secrets:
   - `CLOUDFLARE_API_TOKEN` - Your API token from Step 1
   - `CLOUDFLARE_ACCOUNT_ID` - Find at [dash.cloudflare.com](https://dash.cloudflare.com) > right sidebar > **Account ID**

### Option B: Manual Deploy via Wrangler CLI

```bash
# Set your API token
export CLOUDFLARE_API_TOKEN="your-token-here"

# Deploy to production
npm run deploy

# Or deploy preview branch
npm run deploy:preview
```

---

## Step 4: Set Up Bindings (Optional - for KV/D1/R2)

If you want to use the contact form with KV/D1 storage:

### KV Namespace (for sessions/caching)
```bash
# Create KV namespace
npx wrangler kv namespace create SESSION
npx wrangler kv namespace create SESSION --preview

# Add the IDs to wrangler.toml (uncomment and fill in):
# [[kv_namespaces]]
# binding = "SESSION"
# id = "your-production-kv-id"
# preview_id = "your-preview-kv-id"
```

### D1 Database (for contact form storage)
```bash
# Create D1 database
npx wrangler d1 create portfolio-db

# Add the ID to wrangler.toml (uncomment and fill in):
# [[d1_databases]]
# binding = "DB"
# database_name = "portfolio-db"
# database_id = "your-d1-database-id"

# Run migrations
npx wrangler d1 execute portfolio-db --command="CREATE TABLE contact_submissions (...)" --remote
```

### R2 Bucket (for file uploads)
```bash
# Create R2 bucket
npx wrangler r2 bucket create portfolio-uploads

# Add to wrangler.toml (uncomment):
# [[r2_buckets]]
# binding = "UPLOADS"
# bucket_name = "portfolio-uploads"
```

### Add Secrets to Workers
```bash
# Add email service API key (e.g., Resend)
npx wrangler secret put RESEND_API_KEY

# Add Turnstile secret for CAPTCHA
npx wrangler secret put TURNSTILE_SECRET_KEY
```

---

## Step 5: Custom Domain (Optional)

```bash
# Add custom domain
npx wrangler custom-domain add portfolio.izo.dev --env production

# Or via dashboard: Workers & Pages > your worker > Triggers > Custom Domains
```

---

## Local Development Commands

```bash
# Start dev server (with Workers bindings via platform proxy)
npm run dev

# Build for production
npm run build

# Preview production build locally (with Workers runtime)
npm run preview

# Deploy manually
npm run deploy

# Deploy preview branch
npm run deploy:preview

# Generate TypeScript types for bindings
npm run cf-typegen

# View logs
npx wrangler tail

# List deployments
npx wrangler deployments list
```

---

## Project Structure

```
izo-portfolio/
├── src/
│   ├── layouts/
│   │   └── BaseLayout.astro      # Main layout with header/footer
│   ├── components/
│   │   ├── Hero.astro            # Hero section
│   │   ├── Section.astro         # Reusable section wrapper
│   │   └── Card.astro            # Project/feature cards
│   ├── pages/
│   │   ├── index.astro           # Homepage
│   │   ├── about.astro           # About page
│   │   ├── projects.astro        # Projects listing
│   │   ├── contact.astro         # Contact form (client-side JS)
│   │   └── api/
│   │       ├── health.ts         # Health check endpoint
│   │       └── contact.ts        # Contact form API (server-side)
│   └── env.d.ts                  # TypeScript types for Cloudflare bindings
├── public/
│   └── favicon.svg
├── dist/                          # Build output (gitignored)
├── .github/workflows/deploy.yml  # GitHub Actions workflow
├── astro.config.mjs              # Astro configuration (Workers adapter)
├── wrangler.toml                 # Cloudflare Workers config
├── package.json
└── DEPLOYMENT.md                 # This file
```

---

## Architecture: Static + Dynamic

This project uses **`output: 'server'`** (Workers SSR mode):
- **Static assets** (CSS, JS, images) served from `dist/client/` via Workers Assets
- **Dynamic routes** (API endpoints, SSR pages) handled by `dist/server/entry.mjs`
- **API routes** in `src/pages/api/` become Workers endpoints
- **Bindings** (KV, D1, R2, DO) available in `locals.runtime.env`

---

## Adding Features

### Content Collections (Blog/Projects)

```bash
npm install @astrojs/mdx
```

Create `src/content/config.ts`:
```typescript
import { defineCollection, z } from 'astro:content';

const projects = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
    featured: z.boolean().default(false),
    github: z.string().url().optional(),
    demo: z.string().url().optional(),
  }),
});

export const collections = { projects };
```

### Rate Limiting (Durable Objects)

Uncomment in `wrangler.toml`:
```toml
[[durable_objects.bindings]]
name = "RATE_LIMITER"
class_name = "RateLimiter"
```

Create `src/durable-objects/rate-limiter.ts`:
```typescript
export class RateLimiter {
  constructor(private state: DurableObjectState, private env: CloudflareEnv) {}

  async fetch(request: Request) {
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const key = `ratelimit:${ip}`;
    const now = Date.now();
    const window = 60 * 1000; // 1 minute
    const limit = 10; // 10 requests/minute

    const requests = (await this.state.storage.get<number[]>(key)) || [];
    const recent = requests.filter(t => now - t < window);

    if (recent.length >= limit) {
      return new Response('Rate limited', { status: 429 });
    }

    recent.push(now);
    await this.state.storage.put(key, recent);
    return new Response('OK');
  }
}
```

---

## Useful Commands

```bash
# View real-time logs
npx wrangler tail --format=pretty

# List all deployments
npx wrangler deployments list

# Rollback to previous deployment
npx wrangler rollback <deployment-id>

# Check bindings locally
npx wrangler dev --local

# Test API endpoints locally
curl http://localhost:4321/api/health
curl -X POST http://localhost:4321/api/contact \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@test.com","message":"Hello"}'
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Build fails | Check Node version (22+), run `npm ci` |
| Deploy fails | Verify API token has Workers:Edit permission |
| 404 on API routes | Ensure `output: 'server'` in astro.config.mjs |
| Bindings undefined | Run `npm run cf-typegen` and check `wrangler.toml` |
| KV/D1 not working | Create namespaces/databases and add IDs to wrangler.toml |
| Custom domain SSL | Wait 5-10 min for Cloudflare provisioning |
| CORS errors | Add CORS headers in API responses |

---

## Resources

- [Astro Cloudflare Adapter](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Wrangler CLI Docs](https://developers.cloudflare.com/workers/wrangler/)
- [GitHub Actions for Workers](https://github.com/cloudflare/wrangler-action)
- [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [D1 Database](https://developers.cloudflare.com/d1/)
- [Workers KV](https://developers.cloudflare.com/kv/)
- [R2 Storage](https://developers.cloudflare.com/r2/)