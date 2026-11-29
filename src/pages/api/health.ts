import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const GET: APIRoute = async ({ locals }) => {
  // Access Workers bindings via the new import
  const cfEnv = env;

  // Example: Check KV namespace if configured
  let kvStatus = 'not configured';
  if (cfEnv.SESSION) {
    try {
      await cfEnv.SESSION.put('health-check', Date.now().toString());
      const value = await cfEnv.SESSION.get('health-check');
      kvStatus = value ? 'connected' : 'failed';
    } catch {
      kvStatus = 'error';
    }
  }

  // Example: Check D1 database if configured
  let dbStatus = 'not configured';
  if (cfEnv.DB) {
    try {
      await cfEnv.DB.prepare('SELECT 1').run();
      dbStatus = 'connected';
    } catch {
      dbStatus = 'error';
    }
  }

  return new Response(JSON.stringify({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: cfEnv.ENVIRONMENT || 'development',
    bindings: {
      kv: kvStatus,
      database: dbStatus,
      r2: cfEnv.UPLOADS ? 'configured' : 'not configured',
    },
  }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
    },
  });
};