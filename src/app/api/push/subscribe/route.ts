import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedUser } from '@/lib/auth/permissions';
import { ERP_COLLECTIONS } from '@/lib/firebase/collections';
import { updateDocument } from '@/lib/firebase/firestore';
import { logAuditAction } from '@/lib/services/audit-service';
import {
  deactivatePushSubscription,
  upsertPushSubscription,
} from '@/lib/push/subscription-service';

const SubscribeSchema = z.object({
  endpoint: z
    .string()
    .url('Invalid push endpoint URL')
    .refine((val) => val.startsWith('https://'), 'Push endpoint must use HTTPS'),
  keys: z.object({
    p256dh: z.string().min(20, 'Invalid p256dh key').max(512),
    auth: z.string().min(10, 'Invalid auth secret').max(256),
  }),
  platform: z.string().max(100).optional(),
  isTwa: z.boolean().optional(),
});

const UnsubscribeSchema = z.object({
  endpoint: z.string().url().optional(),
  subscriptionId: z.string().min(5).max(120).optional(),
});

const PreferenceSchema = z.object({
  dailyReportRemindersEnabled: z.boolean(),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const raw = await req.json();
    const parsed = SubscribeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid push subscription payload.' },
        { status: 400 }
      );
    }

    const userAgent = req.headers.get('user-agent') || '';
    const record = await upsertPushSubscription({
      user,
      endpoint: parsed.data.endpoint,
      keys: parsed.data.keys,
      userAgent,
      platform: parsed.data.platform,
      isTwa: parsed.data.isTwa,
    });

    await logAuditAction({
      actorUid: user.uid,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'register_push_subscription',
      resourceType: 'push_subscription',
      resourceId: record.id,
      details: `Registered push notification device (${record.deviceLabel}) for ${user.employeeId}`,
    });

    return NextResponse.json({
      success: true,
      subscription: {
        id: record.id,
        deviceLabel: record.deviceLabel,
        isTwa: record.isTwa,
        active: record.active,
        updatedAt: record.updatedAt,
      },
    });
  } catch (err: any) {
    const status = err.message?.startsWith('UNAUTHORIZED') ? 401 : err.message?.startsWith('FORBIDDEN') ? 403 : 500;
    return NextResponse.json({ success: false, error: err.message }, { status });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireAuthenticatedUser();
    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const parsed = UnsubscribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid unsubscribe payload.' },
        { status: 400 }
      );
    }

    const deactivatedCount = await deactivatePushSubscription({
      staffUid: user.uid,
      endpoint: parsed.data.endpoint,
      subscriptionId: parsed.data.subscriptionId,
    });

    await logAuditAction({
      actorUid: user.uid,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'deactivate_push_subscription',
      resourceType: 'push_subscription',
      resourceId: parsed.data.subscriptionId || user.uid,
      details: `Deactivated ${deactivatedCount} push notification device(s)`,
    });

    return NextResponse.json({ success: true, deactivatedCount });
  } catch (err: any) {
    const status = err.message?.startsWith('UNAUTHORIZED') ? 401 : err.message?.startsWith('FORBIDDEN') ? 403 : 500;
    return NextResponse.json({ success: false, error: err.message }, { status });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const raw = await req.json();
    const parsed = PreferenceSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'dailyReportRemindersEnabled boolean is required.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    await updateDocument(ERP_COLLECTIONS.employees, user.uid, {
      notificationPreferences: {
        dailyReportRemindersEnabled: parsed.data.dailyReportRemindersEnabled,
        updatedAt: now,
      },
      updatedAt: now,
    });

    await logAuditAction({
      actorUid: user.uid,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'update_notification_preferences',
      resourceType: 'push_subscription',
      resourceId: user.uid,
      details: `Daily report push reminders ${parsed.data.dailyReportRemindersEnabled ? 'enabled' : 'disabled'} by user`,
    });

    return NextResponse.json({
      success: true,
      dailyReportRemindersEnabled: parsed.data.dailyReportRemindersEnabled,
    });
  } catch (err: any) {
    const status = err.message?.startsWith('UNAUTHORIZED') ? 401 : 500;
    return NextResponse.json({ success: false, error: err.message }, { status });
  }
}
