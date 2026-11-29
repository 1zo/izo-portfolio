/// <reference types="astro/client" />

// Cloudflare Workers bindings - available via `import { env } from 'cloudflare:workers'`
interface CloudflareEnv {
  // KV Namespace for sessions/caching
  SESSION?: KVNamespace;

  // D1 Database
  DB?: D1Database;

  // R2 Bucket
  UPLOADS?: R2Bucket;

  // Durable Objects
  RATE_LIMITER?: DurableObjectNamespace;

  // Secrets (set in Cloudflare dashboard via `wrangler secret put`)
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;

  // Environment
  ENVIRONMENT?: string;
}

// Type augmentation for Astro locals
declare namespace App {
  interface Locals {
    runtime: {
      env: CloudflareEnv;
      cf: IncomingRequestCfProperties;
      ctx: ExecutionContext;
    };
  }
}