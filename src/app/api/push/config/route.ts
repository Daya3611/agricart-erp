import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/auth/permissions';
import { getVapidConfig } from '@/lib/push/web-push';
import { getUserNotificationStatus } from '@/lib/push/subscription-service';
import { getSystemSettings } from '@/lib/services/settings-service';
import { formatHhMm12h } from '@/lib/services/reminder-service';

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const vapid = getVapidConfig();
    const [settings, status] = await Promise.all([
      getSystemSettings(),
      getUserNotificationStatus(user.uid),
    ]);

    const scheduleTimes = settings.reminderSettings?.scheduleTimes || {
      first: '18:00',
      second: '18:45',
      final: settings.reportingSettings?.defaultDeadline || '19:00',
    };

    const enabledByUser =
      user.notificationPreferences?.dailyReportRemindersEnabled !== false;

    return NextResponse.json({
      success: true,
      configured: vapid.configured,
      publicKey: vapid.configured ? vapid.publicKey : '',
      pushRemindersEnabled:
        Boolean(settings.reminderSettings?.enabled) &&
        settings.reminderSettings?.pushEnabled !== false,
      userEnabled: enabledByUser,
      scheduleTimes,
      deadlineDisplay: formatHhMm12h(scheduleTimes.final),
      activeDevicesCount: status.activeDevicesCount,
      devices: status.devices,
      lastReminderReceivedAt: status.lastReminderReceivedAt,
    });
  } catch (err: any) {
    const status = err.message?.startsWith('UNAUTHORIZED') ? 401 : 500;
    return NextResponse.json({ success: false, error: err.message }, { status });
  }
}
