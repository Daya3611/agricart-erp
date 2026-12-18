import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { ERP_COLLECTIONS } from '@/lib/firebase/collections';
import { requireAdmin } from '@/lib/auth/permissions';
import { getOperationalDateString } from '@/lib/utils/date-utils';
import { getVapidConfig } from '@/lib/push/web-push';
import type { PushDeliveryLog } from '@/types';

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const targetDate = searchParams.get('date') || getOperationalDateString();

    const [logsSnap, subsSnap] = await Promise.all([
      adminDb
        .collection(ERP_COLLECTIONS.pushDeliveryLogs)
        .where('reportDate', '==', targetDate)
        .orderBy('createdAt', 'desc')
        .limit(200)
        .get(),
      adminDb
        .collection(ERP_COLLECTIONS.pushSubscriptions)
        .where('active', '==', true)
        .get(),
    ]);

    const logs = logsSnap.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
    })) as PushDeliveryLog[];

    const sentCount = logs.filter((l) => l.status === 'sent').length;
    const failedCount = logs.filter((l) => l.status === 'failed').length;
    const cancelledCount = logs.filter((l) => l.status === 'cancelled').length;
    const skippedCount = logs.filter((l) => l.status === 'skipped').length;

    const byStage = {
      first_reminder: logs.filter((l) => l.stage === 'first_reminder' && l.status === 'sent').length,
      second_reminder: logs.filter((l) => l.stage === 'second_reminder' && l.status === 'sent').length,
      final_deadline: logs.filter((l) => l.stage === 'final_deadline' && l.status === 'sent').length,
    };

    const failedDeliveries = logs
      .filter((l) => l.status === 'failed')
      .slice(0, 30)
      .map((l) => ({
        id: l.id,
        staffName: l.staffName,
        employeeId: l.employeeId,
        stage: l.stage,
        reason: l.reason || 'Delivery failed',
        httpStatus: l.httpStatus,
        createdAt: l.createdAt,
      }));

    const vapid = getVapidConfig();

    return NextResponse.json({
      success: true,
      date: targetDate,
      vapidConfigured: vapid.configured,
      activeSubscriptionsCount: subsSnap.size,
      stats: {
        totalLogs: logs.length,
        sentCount,
        failedCount,
        cancelledCount,
        skippedCount,
        byStage,
      },
      failedDeliveries,
      recentLogs: logs.slice(0, 25).map((l) => ({
        id: l.id,
        staffName: l.staffName,
        employeeId: l.employeeId,
        stage: l.stage,
        status: l.status,
        reason: l.reason,
        sentAt: l.sentAt || l.createdAt,
      })),
    });
  } catch (err: any) {
    const status = err.message?.startsWith('UNAUTHORIZED') ? 401 : err.message?.startsWith('FORBIDDEN') ? 403 : 500;
    return NextResponse.json({ success: false, error: err.message }, { status });
  }
}
