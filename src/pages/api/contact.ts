import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ request }) => {
  const cfEnv = env;

  try {
    const formData = await request.formData();
    const name = formData.get('name')?.toString().trim();
    const email = formData.get('email')?.toString().trim();
    const projectType = formData.get('project_type')?.toString();
    const budget = formData.get('budget')?.toString();
    const message = formData.get('message')?.toString().trim();

    // Validation
    if (!name || !email || !message) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(JSON.stringify({ error: 'Invalid email format' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const submission = {
      id: crypto.randomUUID(),
      name,
      email,
      projectType: projectType || 'not specified',
      budget: budget || 'not specified',
      message,
      timestamp: new Date().toISOString(),
      ip: request.headers.get('cf-connecting-ip') || 'unknown',
    };

    // Option 1: Store in KV (if configured)
    if (cfEnv.SESSION) {
      const key = `contact:${submission.id}`;
      await cfEnv.SESSION.put(key, JSON.stringify(submission), {
        expirationTtl: 60 * 60 * 24 * 30, // 30 days
      });
    }

    // Option 2: Store in D1 (if configured)
    if (cfEnv.DB) {
      await cfEnv.DB.prepare(`
        CREATE TABLE IF NOT EXISTS contact_submissions (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          project_type TEXT,
          budget TEXT,
          message TEXT NOT NULL,
          timestamp TEXT NOT NULL,
          ip TEXT
        )
      `).run();

      await cfEnv.DB.prepare(`
        INSERT INTO contact_submissions (id, name, email, project_type, budget, message, timestamp, ip)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        submission.id,
        submission.name,
        submission.email,
        submission.projectType,
        submission.budget,
        submission.message,
        submission.timestamp,
        submission.ip
      ).run();
    }

    // Option 3: Send email via external service (Resend, SendGrid, etc.)
    // Example with Resend (add RESEND_API_KEY to Workers secrets):
    // if (cfEnv.RESEND_API_KEY) {
    //   await fetch('https://api.resend.com/emails', {
    //     method: 'POST',
    //     headers: {
    //       'Authorization': `Bearer ${cfEnv.RESEND_API_KEY}`,
    //       'Content-Type': 'application/json',
    //     },
    //     body: JSON.stringify({
    //       from: 'Portfolio <noreply@yourdomain.com>',
    //       to: ['hello@izo.dev'],
    //       subject: `New Contact: ${name} - ${projectType || 'General'}`,
    //       html: `
    //         <h2>New Contact Form Submission</h2>
    //         <p><strong>Name:</strong> ${name}</p>
    //         <p><strong>Email:</strong> ${email}</p>
    //         <p><strong>Project Type:</strong> ${projectType || 'Not specified'}</p>
    //         <p><strong>Budget:</strong> ${budget || 'Not specified'}</p>
    //         <p><strong>Message:</strong></p>
    //         <p>${message.replace(/\n/g, '<br>')}</p>
    //       `,
    //     }),
    //   });
    // }

    return new Response(JSON.stringify({
      success: true,
      message: 'Message sent successfully',
      id: submission.id,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Contact form error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};