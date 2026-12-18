import openNextWorker from './.open-next/worker.js';

/**
 * Custom Cloudflare Worker entrypoint wrapping @opennextjs/cloudflare.
 * Handles scheduled Cloudflare Cron Triggers without hitting external network hops.
 */
const worker = {
  fetch(request, env, ctx) {
    return openNextWorker.fetch(request, env, ctx);
  },

  async scheduled(_controller, env, ctx) {
    const baseUrl = (env && env.APP_URL) || 'https://erp.agricartfpc.in';
    const cronSecret = (env && env.CRON_SECRET) || '';

    const cronRequest = new Request(`${baseUrl.replace(/\/$/, '')}/api/cron/reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(cronSecret ? { Authorization: `Bearer ${cronSecret}` } : {}),
      },
    });

    ctx.waitUntil(
      openNextWorker.fetch(cronRequest, env, ctx).then(async (response) => {
        if (!response.ok) {
          const text = await response.text().catch(() => '');
          console.error('Scheduled reminder cron error:', response.status, text);
        }
      })
    );
  },
};

export default worker;
