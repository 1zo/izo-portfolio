// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// https://astro.build/config
export default defineConfig({
  site: 'https://izo-portfolio.your-subdomain.workers.dev',
  adapter: cloudflare({
    // Enable platform proxy for local dev with bindings
    platformProxy: {
      enabled: true,
      configPath: './wrangler.toml',
    },
  }),
  output: 'server',  // Workers deployment (SSR/edge functions)
  compressHTML: true,
  prefetch: true,
});