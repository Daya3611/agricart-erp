import { adminDb } from '@/lib/firebase/admin';
import { ERP_COLLECTIONS } from '@/lib/firebase/collections';
import { fetchCollection, saveDocument, updateDocument } from '@/lib/firebase/firestore';
import type { PushDeliveryLog, PushSubscriptionRecord, UserProfile } from '@/types';
import { base64UrlEncode } from './web-push';

function parseDeviceLabel(userAgent?: string, platform?: string, isTwa?: boolean): string {
  const ua = (userAgent || '').toLowerCase();
  const os = ua.includes('android')
    ? 'Android'
    : ua.includes('iphone') || ua.includes('ipad')
      ? 'iOS'
      : ua.includes('windows')
        ? 'Windows'
        : ua.includes('mac os')
          ? 'macOS'
          : platform || 'Browser';
  const mode = isTwa ? 'TWA App' : ua.includes('wv') ? 'Android WebView' : 'Web Browser';
  return `${os} • ${mode}`;
}

export async function createEndpointSubscriptionId(endpoint: string): Promise<string> {
  const bytes = new TextEncoder().encode(endpoint.trim());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return `pushsub_${base64UrlEncode(new Uint8Array(digest)).slice(0, 40)}`;
}

export async function upsertPushSubscription(params: {
  user: UserProfile;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string;
  platform?: string;
  isTwa?: boolean;
}): Promise<PushSubscriptionRecord> {
  const { user, endpoint, keys, userAgent, platform, isTwa } = params;
  const id = await createEndpointSubscriptionId(endpoint);
  const now = new Date().toISOString();

  const existing = await adminDb
    .collection(ERP_COLLECTIONS.pushSubscriptions)
    .doc(id)
    .get();

  const primaryCenterId = user.assignedCenterIds?.[0] || '';
  const deviceLabel = parseDeviceLabel(userAgent, platform, isTwa);

  const record: PushSubscriptionRecord = {
    id,
    staffUid: user.uid,
    employeeId: user.employeeId,
    staffName: user.fullName,
    centerId: primaryCenterId,
    departmentId: user.departmentId || '',
    endpoint: endpoint.trim(),
    keys: {
      p256dh: keys.p256dh.trim(),
      auth: keys.auth.trim(),
    },
    userAgent: userAgent ? userAgent.slice(0, 300) : '',
    platform: platform ? platform.slice(0, 80) : '',
    isTwa: Boolean(isTwa),
    deviceLabel,
    active: true,
    failureCount: 0,
    createdAt: existing.exists ? (existing.data()?.createdAt || now) : now,
    updatedAt: now,
  };

  await saveDocument(ERP_COLLECTIONS.pushSubscriptions, id, record);

  // Automatically opt employee into reminders when they explicitly register a device
  await updateDocument(ERP_COLLECTIONS.employees, user.uid, {
    notificationPreferences: {
      dailyReportRemindersEnabled: true,
      updatedAt: now,
    },
  });

  return record;
}

export async function deactivatePushSubscription(params: {
  staffUid: string;
  endpoint?: string;
  subscriptionId?: string;
}): Promise<number> {
  const { staffUid, endpoint, subscriptionId } = params;
  const now = new Date().toISOString();

  if (endpoint || subscriptionId) {
    const id = subscriptionId || (endpoint ? await createEndpointSubscriptionId(endpoint) : '');
    if (!id) return 0;
    const snap = await adminDb.collection(ERP_COLLECTIONS.pushSubscriptions).doc(id).get();
    if (!snap.exists) return 0;
    const data = snap.data() as PushSubscriptionRecord;
    if (data.staffUid !== staffUid) {
      throw new Error('FORBIDDEN: Cannot modify another user subscription.');
    }
    await updateDocument(ERP_COLLECTIONS.pushSubscriptions, id, {
      active: false,
      updatedAt: now,
    });
    return 1;
  }

  const activeSubs = (await fetchCollection(ERP_COLLECTIONS.pushSubscriptions, [
    { field: 'staffUid', op: '==', value: staffUid },
    { field: 'active', op: '==', value: true },
  ])) as PushSubscriptionRecord[];

  await Promise.all(
    activeSubs.map((sub) =>
      updateDocument(ERP_COLLECTIONS.pushSubscriptions, sub.id, {
        active: false,
        updatedAt: now,
      })
    )
  );

  return activeSubs.length;
}

export async function getUserPushSubscriptions(
  staffUid: string,
  activeOnly = false
): Promise<PushSubscriptionRecord[]> {
  const filters: Array<{ field: string; op: FirebaseFirestore.WhereFilterOp; value: unknown }> = [
    { field: 'staffUid', op: '==', value: staffUid },
  ];
  if (activeOnly) {
    filters.push({ field: 'active', op: '==', value: true });
  }
  const rows = (await fetchCollection(ERP_COLLECTIONS.pushSubscriptions, filters)) as PushSubscriptionRecord[];
  return rows.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function getActiveSubscriptionsForStaffUids(
  staffUids: string[]
): Promise<Map<string, PushSubscriptionRecord[]>> {
  const result = new Map<string, PushSubscriptionRecord[]>();
  const uniqueUids = Array.from(new Set(staffUids.filter(Boolean)));
  if (uniqueUids.length === 0) return result;

  // Firestore 'in' queries allow up to 30 items per batch
  const chunks: string[][] = [];
  for (let i = 0; i < uniqueUids.length; i += 30) {
    chunks.push(uniqueUids.slice(i, i + 30));
  }

  await Promise.all(
    chunks.map(async (chunk) => {
      const snap = await adminDb
        .collection(ERP_COLLECTIONS.pushSubscriptions)
        .where('staffUid', 'in', chunk)
        .where('active', '==', true)
        .get();

      for (const doc of snap.docs) {
        const sub = { id: doc.id, ...doc.data() } as PushSubscriptionRecord;
        const list = result.get(sub.staffUid) || [];
        list.push(sub);
        result.set(sub.staffUid, list);
      }
    })
  );

  return result;
}

export async function markSubscriptionDelivered(subscriptionId: string): Promise<void> {
  const now = new Date().toISOString();
  await updateDocument(ERP_COLLECTIONS.pushSubscriptions, subscriptionId, {
    active: true,
    failureCount: 0,
    lastError: '',
    lastSuccessfulDeliveryAt: now,
    updatedAt: now,
  });
}

export async function markSubscriptionFailure(
  subscriptionId: string,
  params: { expired: boolean; error: string; currentFailureCount: number }
): Promise<void> {
  const now = new Date().toISOString();
  const nextFailures = (params.currentFailureCount || 0) + 1;
  const shouldDeactivate = params.expired || nextFailures >= 5;

  await updateDocument(ERP_COLLECTIONS.pushSubscriptions, subscriptionId, {
    active: !shouldDeactivate,
    failureCount: nextFailures,
    lastError: params.error.slice(0, 240),
    lastFailureAt: now,
    updatedAt: now,
  });
}

export async function getUserNotificationStatus(staffUid: string): Promise<{
  activeDevicesCount: number;
  devices: Array<{
    id: string;
    deviceLabel: string;
    isTwa: boolean;
    active: boolean;
    lastSuccessfulDeliveryAt?: string;
    updatedAt: string;
  }>;
  lastReminderReceivedAt: string | null;
}> {
  const [subscriptions, logs] = await Promise.all([
    getUserPushSubscriptions(staffUid, false),
    fetchCollection(
      ERP_COLLECTIONS.pushDeliveryLogs,
      [{ field: 'staffUid', op: '==', value: staffUid }],
      { orderBy: { field: 'createdAt', direction: 'desc' }, limit: 10 }
    ) as Promise<PushDeliveryLog[]>,
  ]);

  const activeDevices = subscriptions.filter((s) => s.active);
  const lastSent = logs.find((l) => l.status === 'sent');

  return {
    activeDevicesCount: activeDevices.length,
    devices: subscriptions.map((s) => ({
      id: s.id,
      deviceLabel: s.deviceLabel || 'Registered Device',
      isTwa: Boolean(s.isTwa),
      active: s.active,
      lastSuccessfulDeliveryAt: s.lastSuccessfulDeliveryAt,
      updatedAt: s.updatedAt,
    })),
    lastReminderReceivedAt: lastSent?.sentAt || lastSent?.createdAt || null,
  };
}
