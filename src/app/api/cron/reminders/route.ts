import { NextResponse } from 'next/server';
import {
  getMinutesOfDayInTimeZone,
  parseHhMmMinutes,
  processAutomaticMissingReportReminders,
  processDailyPushReminders,
} from '@/lib/services/reminder-service';
import { getSystemSettings } from '@/lib/services/settings-service';
import { logAuditAction } from '@/lib/services/audit-service';
import { requireAdmin } from '@/lib/auth/permissions';
import type { PushReminderStage } from '@/types';

const VALID_STAGES = new Set<PushReminderStage>([
  'first_reminder',
  'second_reminder',
  'final_deadline',
]);

export async function GET(req: Request) {
  return handleCron(req);
}

export async function POST(req: Request) {
  return handleCron(req);
}

async function handleCron(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET || '';

    const { searchParams } = new URL(req.url);
    const secretQuery = searchParams.get('secret');

    let isAuthorized = Boolean(
      cronSecret &&
        ((authHeader && authHeader === `Bearer ${cronSecret}`) ||
          (secretQuery && secretQuery === cronSecret))
    );

    if (!isAuthorized) {
      try {
        await requireAdmin();
        isAuthorized = true;
      } catch {
        isAuthorized = false;
      }
    }

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized scheduled job execution' },
        { status: 401 }
      );
    }

    const targetDate = searchParams.get('date') || undefined;
    const rawStage = searchParams.get('stage') as PushReminderStage | null;
    const stage = rawStage && VALID_STAGES.has(rawStage) ? rawStage : undefined;
    const mode = searchParams.get('mode') || 'all'; // 'push' | 'email' | 'all'

    const pushResult =
      mode === 'email'
        ? null
        : await processDailyPushReminders({ targetDate, stage });

    let emailResult = null;
    if (mode === 'email' || mode === 'all') {
      const settings = await getSystemSettings();
      const tz = settings.reminderSettings?.defaultTimezone || 'Asia/Kolkata';
      const finalMin = parseHhMmMinutes(
        settings.reminderSettings?.scheduleTimes?.final || settings.reportingSettings?.defaultDeadline,
        19 * 60
      );
      const currentMin = getMinutesOfDayInTimeZone(new Date(), tz);
      // Only run end-of-day missing email escalations once the deadline has been reached (unless mode=email)
      if (mode === 'email' || currentMin >= finalMin) {
        emailResult = await processAutomaticMissingReportReminders(targetDate);
      }
    }

    await logAuditAction({
      actorUid: 'system_cron',
      actorName: 'Cron Reminder Scheduler',
      actorRole: 'super_admin',
      action: 'run_reminder_cron',
      resourceType: 'system',
      resourceId: targetDate || 'today',
      details: `Push (${pushResult?.stage || 'none'}): ${pushResult?.notificationsSent || 0} sent, ${pushResult?.failedDeliveries || 0} failed; Email: ${emailResult?.remindersSent || 0} sent`,
    });

    return NextResponse.json({
      success: (pushResult?.success ?? true) && (emailResult?.success ?? true),
      push: pushResult,
      email: emailResult,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
