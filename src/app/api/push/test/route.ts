import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/auth/permissions';
import {
  getUserPushSubscriptions,
  markSubscriptionDelivered,
  markSubscriptionFailure,
} from '@/lib/push/subscription-service';
import { getVapidConfig, sendWebPushNotification } from '@/lib/push/web-push';

export async function POST() {
  try {
    const user = await requireAuthenticatedUser();
    const vapid = getVapidConfig();
    if (!vapid.configured) {
      return NextResponse.json(
        {
          success: false,
          error: vapid.reason || 'Push notifications are not configured on the server (missing VAPID keys).',
        },
        { status: 503 }
      );
    }

    const activeSubs = await getUserPushSubscriptions(user.uid, true);
    if (activeSubs.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'No active push devices registered for this account. Enable notifications first.',
        },
        { status: 400 }
      );
    }

    let delivered = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const sub of activeSubs) {
      const res = await sendWebPushNotification(
        { endpoint: sub.endpoint, keys: sub.keys },
        {
          title: 'Daily Report Reminder Test',
          body: `Push notifications are active for ${user.fullName}. Tap to open Daily Reports.`,
          url: '/staff/daily-report',
          tag: `daily-report-test-${Date.now()}`,
          stage: 'test',
          timestamp: Date.now(),
          silent: false,
        },
        { urgency: 'high', ttlSeconds: 300 }
      );

      if (res.ok) {
        delivered++;
        await markSubscriptionDelivered(sub.id);
      } else {
        failed++;
        errors.push(`${sub.deviceLabel || 'Device'}: ${res.error || `HTTP ${res.status}`}`);
        await markSubscriptionFailure(sub.id, {
          expired: res.expired,
          error: res.error || `HTTP ${res.status}`,
          currentFailureCount: sub.failureCount || 0,
        });
      }
    }

    return NextResponse.json({
      success: delivered > 0,
      delivered,
      failed,
      errors,
      message:
        delivered > 0
          ? `Sent test notification to ${delivered} active device(s).`
          : `Test notification failed: ${errors[0] || 'Unknown push error'}`,
    });
  } catch (err: any) {
    const status = err.message?.startsWith('UNAUTHORIZED') ? 401 : 500;
    return NextResponse.json({ success: false, error: err.message }, { status });
  }
}
