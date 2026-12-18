import assert from 'node:assert/strict';
import {
  base64UrlDecode,
  base64UrlEncode,
  buildVapidAuthorizationHeader,
  encryptWebPushPayload,
  generateVapidKeyPair,
} from '../src/lib/push/web-push';
import {
  buildPushStageNotification,
  getIsoWeekdayInTimeZone,
  getMinutesOfDayInTimeZone,
  getPushDeliveryDocId,
  parseHhMmMinutes,
  resolveDuePushStage,
} from '../src/lib/services/reminder-service';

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
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, toArrayBuffer(data)));
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

async function decryptRfc8291Payload(
  encrypted: Uint8Array,
  uaKeyPair: CryptoKeyPair,
  uaPublicRaw: Uint8Array,
  authSecret: Uint8Array
): Promise<Uint8Array> {
  const salt = encrypted.slice(0, 16);
  const view = new DataView(encrypted.buffer, encrypted.byteOffset, encrypted.byteLength);
  const rs = view.getUint32(16, false);
  assert.equal(rs, 4096, 'Expected aes128gcm record size 4096');
  const idlen = encrypted[20];
  assert.equal(idlen, 65, 'Expected P-256 ephemeral public key length 65');
  const asPublicRaw = encrypted.slice(21, 21 + idlen);
  const ciphertext = encrypted.slice(21 + idlen);

  const asKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(asPublicRaw),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, uaKeyPair.privateKey, 256)
  );

  const encoder = new TextEncoder();
  const prkKey = await hmacSha256(authSecret, sharedSecret);
  const keyInfo = concatBytes(encoder.encode('WebPush: info\x00'), uaPublicRaw, asPublicRaw);
  const ikm = (await hmacSha256(prkKey, concatBytes(keyInfo, new Uint8Array([0x01])))).slice(0, 32);

  const prk = await hmacSha256(salt, ikm);
  const cek = (await hmacSha256(prk, concatBytes(encoder.encode('Content-Encoding: aes128gcm\x00'), new Uint8Array([0x01])))).slice(0, 16);
  const nonce = (await hmacSha256(prk, concatBytes(encoder.encode('Content-Encoding: nonce\x00'), new Uint8Array([0x01])))).slice(0, 12);

  const aesKey = await crypto.subtle.importKey('raw', toArrayBuffer(cek), { name: 'AES-GCM' }, false, ['decrypt']);
  const padded = new Uint8Array(
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv: toArrayBuffer(nonce) }, aesKey, toArrayBuffer(ciphertext))
  );

  // Strip trailing padding delimiter 0x02
  const delimiterIndex = padded.lastIndexOf(0x02);
  assert.ok(delimiterIndex >= 0, 'Expected RFC 8188 0x02 delimiter');
  return padded.slice(0, delimiterIndex);
}

async function runTests() {
  console.log('1. Testing VAPID ES256 keypair & JWT signature verification...');
  const vapid = await generateVapidKeyPair();
  const pubRaw = base64UrlDecode(vapid.publicKey);
  const privRaw = base64UrlDecode(vapid.privateKey);
  assert.equal(pubRaw.length, 65);
  assert.equal(pubRaw[0], 0x04);
  assert.equal(privRaw.length, 32);

  const authHeader = await buildVapidAuthorizationHeader(
    'https://fcm.googleapis.com/fcm/send/sample-token',
    vapid.publicKey,
    vapid.privateKey,
    'mailto:notifications@agricartfpc.in'
  );
  assert.ok(authHeader.startsWith('vapid t='));
  const tokenPart = authHeader.split(' ')[1].replace(/^t=/, '').replace(/,$/, '');
  const [jwtHeaderB64, jwtPayloadB64, jwtSigB64] = tokenPart.split('.');
  const jwtClaims = JSON.parse(new TextDecoder().decode(base64UrlDecode(jwtPayloadB64)));
  assert.equal(jwtClaims.aud, 'https://fcm.googleapis.com');
  assert.equal(jwtClaims.sub, 'mailto:notifications@agricartfpc.in');

  const verifyKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(pubRaw),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify']
  );
  const signatureValid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    verifyKey,
    toArrayBuffer(base64UrlDecode(jwtSigB64)),
    toArrayBuffer(new TextEncoder().encode(`${jwtHeaderB64}.${jwtPayloadB64}`))
  );
  assert.equal(signatureValid, true, 'VAPID JWT ES256 signature must verify with public key');

  console.log('2. Testing RFC 8291 aes128gcm encryption + round-trip decryption...');
  const subscriberPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const uaPublicRaw = new Uint8Array(await crypto.subtle.exportKey('raw', subscriberPair.publicKey));
  const authSecret = crypto.getRandomValues(new Uint8Array(16));

  const sampleJson = JSON.stringify({
    title: 'Daily Report Pending',
    body: 'Your daily work report is still pending. Please submit it before 7:00 PM.',
    url: '/staff/daily-report',
    stage: 'first_reminder',
  });
  const encrypted = await encryptWebPushPayload(new TextEncoder().encode(sampleJson), {
    p256dh: base64UrlEncode(uaPublicRaw),
    auth: base64UrlEncode(authSecret),
  });
  const decrypted = await decryptRfc8291Payload(encrypted, subscriberPair, uaPublicRaw, authSecret);
  assert.equal(new TextDecoder().decode(decrypted), sampleJson);

  console.log('3. Testing Asia/Kolkata reminder schedule windows & stage payloads...');
  const schedule = { first: '18:00', second: '18:45', final: '19:00' };
  assert.equal(resolveDuePushStage(parseHhMmMinutes('17:59', 0), schedule), null);
  assert.equal(resolveDuePushStage(parseHhMmMinutes('18:00', 0), schedule), 'first_reminder');
  assert.equal(resolveDuePushStage(parseHhMmMinutes('18:30', 0), schedule), 'first_reminder');
  assert.equal(resolveDuePushStage(parseHhMmMinutes('18:45', 0), schedule), 'second_reminder');
  assert.equal(resolveDuePushStage(parseHhMmMinutes('19:00', 0), schedule), 'final_deadline');

  // Verify IST conversion at UTC boundary (13:30 UTC = 19:00 IST)
  const utc1330 = new Date('2026-12-18T13:30:00Z');
  assert.equal(getMinutesOfDayInTimeZone(utc1330, 'Asia/Kolkata'), 19 * 60);

  // Verify Weekly Off ISO weekday in IST (Sunday 2026-12-20 = 7, Monday 2026-12-21 = 1)
  assert.equal(getIsoWeekdayInTimeZone('2026-12-20', 'Asia/Kolkata'), 7);
  assert.equal(getIsoWeekdayInTimeZone('2026-12-21', 'Asia/Kolkata'), 1);

  // Verify exact notification titles and bodies
  const firstMsg = buildPushStageNotification('first_reminder', schedule, '2026-12-18');
  assert.equal(firstMsg.title, 'Daily Report Pending');
  assert.equal(firstMsg.body, 'Your daily work report is still pending. Please submit it before 7:00 PM.');

  const secondMsg = buildPushStageNotification('second_reminder', schedule, '2026-12-18');
  assert.equal(secondMsg.title, 'Reminder: Submit Your Daily Report');
  assert.equal(secondMsg.body, 'Your daily report is still not submitted. Please complete it before the deadline.');

  const finalMsg = buildPushStageNotification('final_deadline', schedule, '2026-12-18');
  assert.equal(finalMsg.title, 'Daily Report Deadline');
  assert.equal(finalMsg.body, 'The daily report submission deadline is 7:00 PM. Submit your report now.');

  console.log('4. Testing idempotency document key formatting...');
  assert.equal(
    getPushDeliveryDocId('uid_123', '2026-12-18', 'first_reminder'),
    'push_uid_123_2026-12-18_first_reminder'
  );

  console.log('\nALL PUSH NOTIFICATION CRYPTO & SCHEDULING TESTS PASSED.');
}

runTests().catch((err) => {
  console.error('Push system verification failed:', err);
  process.exit(1);
});
