/**
 * Zero-dependency Web Push (RFC 8291 aes128gcm + RFC 8292 VAPID ES256)
 * Built exclusively on the standard Web Crypto API and Fetch API so it runs
 * identically in Cloudflare Workers, Edge runtimes, and Node.js 20+.
 */

export interface PushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

export interface WebPushTarget {
  endpoint: string;
  keys: PushSubscriptionKeys;
}

export interface WebPushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  stage?: string;
  reportDate?: string;
  timestamp?: number;
  icon?: string;
  badge?: string;
  requireInteraction?: boolean;
  silent?: boolean;
}

export interface WebPushSendResult {
  ok: boolean;
  status: number;
  expired: boolean;
  error?: string;
}

export interface VapidConfigStatus {
  configured: boolean;
  publicKey: string;
  subject: string;
  reason?: string;
}

const DEFAULT_VAPID_SUBJECT = 'mailto:notifications@agricartfpc.in';

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlDecode(input: string): Uint8Array {
  const clean = input.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((acc, part) => acc + part.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    merged.set(part, offset);
    offset += part.length;
  }
  return merged;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(keyBytes),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, toArrayBuffer(data));
  return new Uint8Array(sig);
}

async function hkdfExpandSingleBlock(prk: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const input = concatBytes(info, new Uint8Array([0x01]));
  const block = await hmacSha256(prk, input);
  return block.slice(0, length);
}

export function getVapidConfig(): VapidConfigStatus {
  const publicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || DEFAULT_VAPID_SUBJECT).trim();

  if (!publicKey || !privateKey) {
    return {
      configured: false,
      publicKey,
      subject,
      reason: 'Missing NEXT_PUBLIC_VAPID_PUBLIC_KEY or VAPID_PRIVATE_KEY environment variables.',
    };
  }

  try {
    const pubBytes = base64UrlDecode(publicKey);
    const privBytes = base64UrlDecode(privateKey);
    if (pubBytes.length !== 65 || pubBytes[0] !== 0x04) {
      return {
        configured: false,
        publicKey,
        subject,
        reason: 'NEXT_PUBLIC_VAPID_PUBLIC_KEY must be an uncompressed P-256 key (65 bytes base64url).',
      };
    }
    if (privBytes.length !== 32) {
      return {
        configured: false,
        publicKey,
        subject,
        reason: 'VAPID_PRIVATE_KEY must be a raw 32-byte P-256 private scalar (base64url).',
      };
    }
  } catch (err: any) {
    return {
      configured: false,
      publicKey,
      subject,
      reason: err?.message || 'Invalid base64url encoding in VAPID keys.',
    };
  }

  return {
    configured: true,
    publicKey,
    subject,
  };
}

export async function generateVapidKeyPair(): Promise<{ publicKey: string; privateKey: string }> {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const jwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  if (!jwk.x || !jwk.y || !jwk.d) {
    throw new Error('Failed to export generated P-256 VAPID JWK.');
  }
  const xBytes = base64UrlDecode(jwk.x);
  const yBytes = base64UrlDecode(jwk.y);
  const publicRaw = concatBytes(new Uint8Array([0x04]), xBytes, yBytes);
  return {
    publicKey: base64UrlEncode(publicRaw),
    privateKey: jwk.d,
  };
}

export async function buildVapidAuthorizationHeader(
  endpoint: string,
  publicKeyB64: string,
  privateKeyB64: string,
  subject: string,
  expirationSeconds = 12 * 3600
): Promise<string> {
  const parsedUrl = new URL(endpoint);
  const audience = `${parsedUrl.protocol}//${parsedUrl.host}`;
  const exp = Math.floor(Date.now() / 1000) + Math.min(Math.max(expirationSeconds, 60), 24 * 3600);

  const pubBytes = base64UrlDecode(publicKeyB64);
  if (pubBytes.length !== 65 || pubBytes[0] !== 0x04) {
    throw new Error('Invalid VAPID public key format.');
  }
  const privBytes = base64UrlDecode(privateKeyB64);
  if (privBytes.length !== 32) {
    throw new Error('Invalid VAPID private key length.');
  }

  const encoder = new TextEncoder();
  const headerJson = JSON.stringify({ typ: 'JWT', alg: 'ES256' });
  const claimsJson = JSON.stringify({ aud: audience, exp, sub: subject });
  const signingInputStr = `${base64UrlEncode(encoder.encode(headerJson))}.${base64UrlEncode(encoder.encode(claimsJson))}`;

  const privateJwk: JsonWebKey = {
    kty: 'EC',
    crv: 'P-256',
    x: base64UrlEncode(pubBytes.slice(1, 33)),
    y: base64UrlEncode(pubBytes.slice(33, 65)),
    d: base64UrlEncode(privBytes),
    ext: true,
  };

  const signingKey = await crypto.subtle.importKey(
    'jwk',
    privateJwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    signingKey,
    toArrayBuffer(encoder.encode(signingInputStr))
  );

  const jwt = `${signingInputStr}.${base64UrlEncode(new Uint8Array(signature))}`;
  return `vapid t=${jwt}, k=${publicKeyB64}`;
}

export async function encryptWebPushPayload(
  plaintext: Uint8Array,
  subscriptionKeys: PushSubscriptionKeys
): Promise<Uint8Array> {
  const uaPublic = base64UrlDecode(subscriptionKeys.p256dh);
  const authSecret = base64UrlDecode(subscriptionKeys.auth);

  if (uaPublic.length !== 65 || uaPublic[0] !== 0x04) {
    throw new Error('Subscriber p256dh public key must be 65 bytes uncompressed P-256.');
  }
  if (authSecret.length !== 16) {
    throw new Error('Subscriber auth secret must be 16 bytes.');
  }

  const uaKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(uaPublic),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  const ephemeralKeyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );

  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', ephemeralKeyPair.publicKey));
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'ECDH', public: uaKey },
      ephemeralKeyPair.privateKey,
      256
    )
  );

  const encoder = new TextEncoder();
  const prkKey = await hmacSha256(authSecret, sharedSecret);
  const keyInfo = concatBytes(encoder.encode('WebPush: info\x00'), uaPublic, asPublic);
  const ikm = await hkdfExpandSingleBlock(prkKey, keyInfo, 32);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmacSha256(salt, ikm);

  const cekInfo = encoder.encode('Content-Encoding: aes128gcm\x00');
  const nonceInfo = encoder.encode('Content-Encoding: nonce\x00');

  const cek = await hkdfExpandSingleBlock(prk, cekInfo, 16);
  const nonce = await hkdfExpandSingleBlock(prk, nonceInfo, 12);

  const aesKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(cek),
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );

  // RFC 8188 final record delimiter 0x02
  const paddedPlaintext = concatBytes(plaintext, new Uint8Array([0x02]));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(nonce) },
      aesKey,
      toArrayBuffer(paddedPlaintext)
    )
  );

  const recordSize = 4096;
  if (ciphertext.length + 1 > recordSize) {
    throw new Error('Push payload exceeds single aes128gcm 4096-byte record limit.');
  }

  // RFC 8188 Section 2.1 header: salt (16) || rs (4 BE) || idlen (1 = 65) || asPublic (65)
  const header = new Uint8Array(16 + 4 + 1 + asPublic.length);
  header.set(salt, 0);
  const view = new DataView(header.buffer);
  view.setUint32(16, recordSize, false);
  header[20] = asPublic.length;
  header.set(asPublic, 21);

  return concatBytes(header, ciphertext);
}

export async function sendWebPushNotification(
  target: WebPushTarget,
  payload: WebPushPayload,
  options?: {
    ttlSeconds?: number;
    urgency?: 'very-low' | 'low' | 'normal' | 'high';
    topic?: string;
  }
): Promise<WebPushSendResult> {
  const config = getVapidConfig();
  if (!config.configured) {
    return {
      ok: false,
      status: 500,
      expired: false,
      error: config.reason || 'VAPID keys are not configured.',
    };
  }

  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const encoder = new TextEncoder();
  const payloadBytes = encoder.encode(
    JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || '/staff/daily-report',
      tag: payload.tag || 'daily-report-reminder',
      stage: payload.stage || 'first_reminder',
      reportDate: payload.reportDate,
      timestamp: payload.timestamp || Date.now(),
      icon: payload.icon || '/icons/icon-192.png',
      badge: payload.badge || '/icons/icon-maskable-192.png',
      requireInteraction: Boolean(payload.requireInteraction),
      silent: payload.silent ?? false,
    })
  );

  try {
    const encryptedBody = await encryptWebPushPayload(payloadBytes, target.keys);
    const authHeader = await buildVapidAuthorizationHeader(
      target.endpoint,
      config.publicKey,
      privateKey,
      config.subject
    );

    const headers: Record<string, string> = {
      Authorization: authHeader,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(options?.ttlSeconds ?? 4 * 3600),
      Urgency: options?.urgency || 'high',
    };
    if (options?.topic) {
      headers.Topic = options.topic.slice(0, 32).replace(/[^a-zA-Z0-9_-]/g, '-');
    }

    const response = await fetch(target.endpoint, {
      method: 'POST',
      headers,
      body: toArrayBuffer(encryptedBody),
    });

    if (response.status >= 200 && response.status < 300) {
      return { ok: true, status: response.status, expired: false };
    }

    const errText = await response.text().catch(() => '');
    const expired = response.status === 404 || response.status === 410;
    return {
      ok: false,
      status: response.status,
      expired,
      error: `Push service responded with ${response.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 500,
      expired: false,
      error: err?.message || 'Unexpected Web Push dispatch failure.',
    };
  }
}
