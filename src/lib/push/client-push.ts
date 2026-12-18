'use client';

export type BrowserPushPermission = 'supported-default' | 'granted' | 'denied' | 'unsupported';

export function isPushSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function detectTwaOrStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const referrer = typeof document !== 'undefined' ? document.referrer || '' : '';
  const isAndroidTwaReferrer = referrer.startsWith('android-app://');
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(isAndroidTwaReferrer || isStandalone);
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const clean = base64String.trim();
  const padding = '='.repeat((4 - (clean.length % 4)) % 4);
  const base64 = (clean + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function ensurePushServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!isPushSupported()) {
    throw new Error('Push notifications are not supported on this device or browser.');
  }
  let registration = await navigator.serviceWorker.getRegistration('/');
  if (!registration) {
    registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  }
  return navigator.serviceWorker.ready;
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration('/');
  if (!registration) return null;
  return registration.pushManager.getSubscription();
}

export async function subscribeCurrentDeviceForPush(vapidPublicKey: string): Promise<{
  subscription: PushSubscription;
  json: { endpoint: string; keys: { p256dh: string; auth: string } };
}> {
  if (!vapidPublicKey) {
    throw new Error('Push server VAPID public key is not configured.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Notification permission was blocked in browser/Android settings.'
        : 'Notification permission request was dismissed.'
    );
  }

  const registration = await ensurePushServiceWorker();
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey.buffer.slice(
        applicationServerKey.byteOffset,
        applicationServerKey.byteOffset + applicationServerKey.byteLength
      ) as ArrayBuffer,
    });
  }

  const rawJson = subscription.toJSON();
  if (!rawJson.endpoint || !rawJson.keys?.p256dh || !rawJson.keys?.auth) {
    throw new Error('Browser push subscription returned incomplete encryption keys.');
  }

  return {
    subscription,
    json: {
      endpoint: rawJson.endpoint,
      keys: {
        p256dh: rawJson.keys.p256dh,
        auth: rawJson.keys.auth,
      },
    },
  };
}

export async function saveSubscriptionToServer(payload: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}): Promise<void> {
  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      platform: typeof navigator !== 'undefined' ? navigator.platform : '',
      isTwa: detectTwaOrStandalone(),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to save push notification subscription.');
  }
}

export async function unsubscribeCurrentDeviceFromServer(): Promise<void> {
  const existing = await getExistingPushSubscription();
  const endpoint = existing?.endpoint;
  if (existing) {
    await existing.unsubscribe().catch(() => false);
  }
  await fetch('/api/push/subscribe', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint }),
  });
}
