import { generateVapidKeyPair } from '../src/lib/push/web-push';

async function main() {
  const pair = await generateVapidKeyPair();
  console.log('\nGenerated Web Push VAPID Key Pair (P-256):\n');
  console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${pair.publicKey}`);
  console.log(`VAPID_PRIVATE_KEY=${pair.privateKey}`);
  console.log('VAPID_SUBJECT=mailto:notifications@agricartfpc.in\n');
  console.log('IMPORTANT: Keep VAPID_PRIVATE_KEY strictly server-side (Cloudflare Worker secrets / .env.local).');
}

main().catch((err) => {
  console.error('Failed to generate VAPID keys:', err);
  process.exit(1);
});
