import { adminDb } from '@/lib/firebase/admin';
import { ERP_COLLECTIONS } from '@/lib/firebase/collections';
import { sendEmail } from '@/lib/email/resend';
import { getDailyReminderEmail, getManagerEscalationEmail } from '@/lib/email/templates';
import { logAuditAction } from '@/lib/services/audit-service';
import { getSystemSettings } from '@/lib/services/settings-service';
import { getActiveSubscriptionsForStaffUids, markSubscriptionDelivered, markSubscriptionFailure } from '@/lib/push/subscription-service';
import { getVapidConfig, sendWebPushNotification } from '@/lib/push/web-push';
import { getOperationalDateString } from '@/lib/utils/date-utils';
import type {
  DailyReport,
  FieldReport,
  PushDeliveryLog,
  PushReminderStage,
  ReminderLog,
  UserProfile,
} from '@/types';

const SUBMITTED_STATUSES = new Set(['submitted', 'under_review', 'resubmitted', 'approved']);
const ALL_PUSH_STAGES: PushReminderStage[] = ['first_reminder', 'second_reminder', 'final_deadline'];

export interface PushScheduleConfig {
  first: string;
  second: string;
  final: string;
}

export function parseHhMmMinutes(hhmm: string | undefined, fallbackMinutes: number): number {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm.trim())) {
    return fallbackMinutes;
  }
  const [h, m] = hhmm.trim().split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return fallbackMinutes;
  }
  return h * 60 + m;
}

export function formatHhMm12h(hhmm: string | undefined): string {
  const totalMinutes = parseHhMmMinutes(hhmm, 19 * 60);
  const hour24 = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function getMinutesOfDayInTimeZone(date: Date = new Date(), timeZone = 'Asia/Kolkata'): number {
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  const [h, m] = formatted.split(':').map(Number);
  const safeHour = h === 24 ? 0 : h;
  return safeHour * 60 + m;
}

export function getIsoWeekdayInTimeZone(dateStr: string, timeZone = 'Asia/Kolkata'): number {
  // Use midday IST so daylight or UTC edges never shift the calendar day
  const probe = new Date(`${dateStr}T12:00:00+05:30`);
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
  }).format(probe);
  const map: Record<string, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7,
  };
  return map[weekday] || 1;
}

export function resolveDuePushStage(
  currentMinutes: number,
  scheduleTimes: PushScheduleConfig,
  explicitStage?: PushReminderStage
): PushReminderStage | null {
  if (explicitStage) return explicitStage;

  const firstMin = parseHhMmMinutes(scheduleTimes.first, 18 * 60);
  const secondMin = parseHhMmMinutes(scheduleTimes.second, 18 * 60 + 45);
  const finalMin = parseHhMmMinutes(scheduleTimes.final, 19 * 60);

  if (currentMinutes >= finalMin) return 'final_deadline';
  if (currentMinutes >= secondMin) return 'second_reminder';
  if (currentMinutes >= firstMin) return 'first_reminder';
  return null;
}

export function buildPushStageNotification(
  stage: PushReminderStage,
  scheduleTimes: PushScheduleConfig,
  reportDate: string
): { title: string; body: string; url: string; tag: string } {
  const deadlineDisplay = formatHhMm12h(scheduleTimes.final || '19:00');
  const url = `/staff/daily-report?date=${encodeURIComponent(reportDate)}`;
  const tag = `daily-report-${reportDate}-${stage}`;

  if (stage === 'first_reminder') {
    return {
      title: 'Daily Report Pending',
      body: `Your daily work report is still pending. Please submit it before ${deadlineDisplay}.`,
      url,
      tag,
    };
  }
  if (stage === 'second_reminder') {
    return {
      title: 'Reminder: Submit Your Daily Report',
      body: 'Your daily report is still not submitted. Please complete it before the deadline.',
      url,
      tag,
    };
  }
  return {
    title: 'Daily Report Deadline',
    body: `The daily report submission deadline is ${deadlineDisplay}. Submit your report now.`,
    url,
    tag,
  };
}

export function getPushDeliveryDocId(staffUid: string, reportDate: string, stage: PushReminderStage): string {
  return `push_${staffUid}_${reportDate}_${stage}`;
}

/**
 * Immediately marks any un-sent reminder stages for `(staffUid, reportDate)` as cancelled
 * once a daily report is submitted so subsequent runs never notify this employee for today.
 */
export async function cancelPendingRemindersForUserDate(staffUid: string, reportDate: string): Promise<number> {
  try {
    if (!staffUid || !reportDate) return 0;

    const refs = ALL_PUSH_STAGES.map((stage) =>
      adminDb
        .collection(ERP_COLLECTIONS.pushDeliveryLogs)
        .doc(getPushDeliveryDocId(staffUid, reportDate, stage))
    );

    const existingSnaps = await adminDb.getAll(...refs);
    const batch = adminDb.batch();
    const now = new Date().toISOString();
    let cancelled = 0;

    existingSnaps.forEach((snap: any, index: number) => {
      if (snap.exists) return;
      const stage = ALL_PUSH_STAGES[index];
      const id = refs[index].id;
      const cancelLog: PushDeliveryLog = {
        id,
        idempotencyKey: id,
        staffUid,
        employeeId: '',
        staffName: '',
        reportDate,
        stage,
        title: 'Cancelled after submission',
        body: 'Report already submitted by employee',
        status: 'cancelled',
        reason: 'report_submitted',
        createdAt: now,
        updatedAt: now,
      };
      batch.set(refs[index], cancelLog);
      cancelled++;
    });

    if (cancelled > 0) {
      await batch.commit();
    }
    return cancelled;
  } catch (err) {
    console.warn('cancelPendingRemindersForUserDate warning:', err);
    return 0;
  }
}

export interface PushReminderExecutionResult {
  success: boolean;
  date: string;
  stage: PushReminderStage | null;
  checkedStaffCount: number;
  eligibleStaffCount: number;
  notificationsSent: number;
  failedDeliveries: number;
  expiredSubscriptionsDeactivated: number;
  skippedCount: number;
  skippedReason?: string;
  errors: string[];
}

export async function processDailyPushReminders(options?: {
  targetDate?: string;
  stage?: PushReminderStage;
  referenceDate?: Date;
}): Promise<PushReminderExecutionResult> {
  const nowDate = options?.referenceDate || new Date();
  const settings = await getSystemSettings();
  const timeZone = settings.reminderSettings?.defaultTimezone || settings.reportingConfig?.timezone || 'Asia/Kolkata';
  const todayStr = getOperationalDateString(nowDate, timeZone);
  const targetDate = options?.targetDate || todayStr;

  const baseResult: PushReminderExecutionResult = {
    success: true,
    date: targetDate,
    stage: null,
    checkedStaffCount: 0,
    eligibleStaffCount: 0,
    notificationsSent: 0,
    failedDeliveries: 0,
    expiredSubscriptionsDeactivated: 0,
    skippedCount: 0,
    errors: [],
  };

  try {
    // 1. Never send reminders for past dates or future dates
    if (targetDate !== todayStr) {
      return {
        ...baseResult,
        skippedReason: `Skipped: reminders only run for the current IST date (${todayStr}), received ${targetDate}.`,
      };
    }

    if (!settings.reminderSettings?.enabled || settings.reminderSettings?.pushEnabled === false) {
      return {
        ...baseResult,
        skippedReason: 'Automatic push reminders are disabled in system settings.',
      };
    }

    const vapid = getVapidConfig();
    if (!vapid.configured) {
      return {
        ...baseResult,
        success: false,
        skippedReason: vapid.reason || 'VAPID keys are not configured.',
        errors: [vapid.reason || 'Missing VAPID configuration'],
      };
    }

    const scheduleTimes: PushScheduleConfig = {
      first: settings.reminderSettings?.scheduleTimes?.first || '18:00',
      second: settings.reminderSettings?.scheduleTimes?.second || '18:45',
      final: settings.reminderSettings?.scheduleTimes?.final || settings.reportingSettings?.defaultDeadline || '19:00',
    };

    const currentMinutes = getMinutesOfDayInTimeZone(nowDate, timeZone);
    const stage = resolveDuePushStage(currentMinutes, scheduleTimes, options?.stage);
    if (!stage) {
      return {
        ...baseResult,
        skippedReason: `Before first scheduled reminder window (${scheduleTimes.first} ${timeZone}).`,
      };
    }
    baseResult.stage = stage;

    // 2. Respect Holidays & Weekly Off rules before scanning employees
    const holidays = settings.reportingConfig?.holidays || [];
    if (holidays.some((h) => h.date === targetDate)) {
      return {
        ...baseResult,
        skippedReason: `Skipped: ${targetDate} is configured as an organizational holiday.`,
      };
    }

    const workingDays = settings.reportingConfig?.workingDays || [1, 2, 3, 4, 5, 6];
    const isoWeekday = getIsoWeekdayInTimeZone(targetDate, timeZone);
    if (!workingDays.includes(isoWeekday)) {
      return {
        ...baseResult,
        skippedReason: `Skipped: ${targetDate} is a weekly off day.`,
      };
    }

    // 3. Batch-fetch active staff, submitted field/legacy reports for today, and approved active leaves
    const [usersSnap, fieldReportsSnap, legacyReportsSnap, leavesSnap] = await Promise.all([
      adminDb
        .collection(ERP_COLLECTIONS.employees)
        .where('role', '==', 'staff')
        .where('accountStatus', '==', 'active')
        .get(),
      adminDb
        .collection(ERP_COLLECTIONS.fieldReports)
        .where('reportDate', '==', targetDate)
        .get(),
      adminDb
        .collection(ERP_COLLECTIONS.dailyReports)
        .where('reportDate', '==', targetDate)
        .get(),
      adminDb
        .collection(ERP_COLLECTIONS.leaveRecords)
        .where('approvalStatus', '==', 'approved')
        .where('endDate', '>=', targetDate)
        .get(),
    ]);

    const staffMembers = usersSnap.docs.map((doc: any) => doc.data() as UserProfile);
    baseResult.checkedStaffCount = staffMembers.length;

    const submittedStaffUids = new Set<string>();
    for (const doc of fieldReportsSnap.docs) {
      const r = doc.data() as FieldReport;
      if (r.staffUid && SUBMITTED_STATUSES.has(r.status)) {
        submittedStaffUids.add(r.staffUid);
      }
    }
    for (const doc of legacyReportsSnap.docs) {
      const r = doc.data() as DailyReport;
      if (r.staffUid && SUBMITTED_STATUSES.has(r.status)) {
        submittedStaffUids.add(r.staffUid);
      }
    }

    const onLeaveStaffUids = new Set<string>();
    for (const doc of leavesSnap.docs) {
      const l = doc.data();
      if (l.staffUid && l.startDate <= targetDate && l.endDate >= targetDate) {
        onLeaveStaffUids.add(l.staffUid);
      }
    }

    const eligibleStaff = staffMembers.filter((staff) => {
      if (submittedStaffUids.has(staff.uid)) return false;
      if (onLeaveStaffUids.has(staff.uid)) return false;
      if (staff.notificationPreferences?.dailyReportRemindersEnabled === false) return false;
      if (staff.joiningDate && staff.joiningDate > targetDate) return false;
      return true;
    });

    baseResult.eligibleStaffCount = eligibleStaff.length;
    baseResult.skippedCount = staffMembers.length - eligibleStaff.length;

    if (eligibleStaff.length === 0) {
      return baseResult;
    }

    // 4. Batch-check idempotency logs & fetch active push subscriptions (zero N+1 queries)
    const idempotencyRefs = eligibleStaff.map((staff) =>
      adminDb
        .collection(ERP_COLLECTIONS.pushDeliveryLogs)
        .doc(getPushDeliveryDocId(staff.uid, targetDate, stage))
    );

    const logSnaps: FirebaseFirestore.DocumentSnapshot[] = [];
    for (let i = 0; i < idempotencyRefs.length; i += 100) {
      const chunk = idempotencyRefs.slice(i, i + 100);
      const snaps = await adminDb.getAll(...chunk);
      logSnaps.push(...snaps);
    }

    const pendingStaff = eligibleStaff.filter((_, idx) => !logSnaps[idx]?.exists);
    baseResult.skippedCount += eligibleStaff.length - pendingStaff.length;

    if (pendingStaff.length === 0) {
      return baseResult;
    }

    const subscriptionsByUid = await getActiveSubscriptionsForStaffUids(
      pendingStaff.map((s) => s.uid)
    );

    const message = buildPushStageNotification(stage, scheduleTimes, targetDate);
    const urgency = settings.reminderSettings?.useNormalPriority === false ? 'normal' : 'high';
    const timestamp = nowDate.getTime();
    const nowIso = nowDate.toISOString();

    for (const staff of pendingStaff) {
      const subs = subscriptionsByUid.get(staff.uid) || [];
      const docId = getPushDeliveryDocId(staff.uid, targetDate, stage);

      if (subs.length === 0) {
        baseResult.skippedCount++;
        continue;
      }

      let deliveredForUser = 0;
      let lastSubId = subs[0].id;
      let lastStatus = 0;
      let lastError = '';

      for (const sub of subs) {
        lastSubId = sub.id;
        const dispatch = await sendWebPushNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          {
            title: message.title,
            body: message.body,
            url: message.url,
            tag: message.tag,
            stage,
            reportDate: targetDate,
            timestamp,
            silent: false,
            requireInteraction: stage === 'final_deadline',
          },
          { urgency, ttlSeconds: 3600, topic: `daily-${targetDate}` }
        );

        lastStatus = dispatch.status;
        if (dispatch.ok) {
          deliveredForUser++;
          await markSubscriptionDelivered(sub.id);
        } else {
          lastError = dispatch.error || `HTTP ${dispatch.status}`;
          baseResult.failedDeliveries++;
          if (dispatch.expired) {
            baseResult.expiredSubscriptionsDeactivated++;
          }
          await markSubscriptionFailure(sub.id, {
            expired: dispatch.expired,
            error: lastError,
            currentFailureCount: sub.failureCount || 0,
          });
        }
      }

      const logEntry: PushDeliveryLog = {
        id: docId,
        idempotencyKey: docId,
        staffUid: staff.uid,
        employeeId: staff.employeeId,
        staffName: staff.fullName,
        centerId: staff.assignedCenterIds?.[0] || '',
        reportDate: targetDate,
        stage,
        title: message.title,
        body: message.body,
        subscriptionId: lastSubId,
        status: deliveredForUser > 0 ? 'sent' : 'failed',
        reason: deliveredForUser > 0 ? `Delivered to ${deliveredForUser} device(s)` : lastError,
        httpStatus: lastStatus,
        sentAt: deliveredForUser > 0 ? nowIso : undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await adminDb.collection(ERP_COLLECTIONS.pushDeliveryLogs).doc(docId).set(logEntry);

      if (deliveredForUser > 0) {
        baseResult.notificationsSent++;
      } else {
        baseResult.errors.push(`${staff.employeeId} (${staff.fullName}): ${lastError}`);
      }
    }

    await logAuditAction({
      actorUid: 'system_cron',
      actorName: 'Push Reminder Scheduler',
      actorRole: 'super_admin',
      action: `dispatch_push_${stage}`,
      resourceType: 'push_notification',
      resourceId: `${targetDate}_${stage}`,
      details: `Stage ${stage}: sent ${baseResult.notificationsSent}, failed ${baseResult.failedDeliveries}, expired pruned ${baseResult.expiredSubscriptionsDeactivated}`,
    });

    return baseResult;
  } catch (err: any) {
    console.error('processDailyPushReminders error:', err);
    return {
      ...baseResult,
      success: false,
      errors: [...baseResult.errors, err?.message || 'Unknown push reminder failure'],
    };
  }
}

export async function processAutomaticMissingReportReminders(targetDate = getOperationalDateString()) {
  const results = {
    checkedStaffCount: 0,
    remindersSent: 0,
    escalationsSent: 0,
    skippedCount: 0,
    errors: [] as string[],
  };

  try {
    const appUrl = process.env.APP_URL || 'https://erp.agricartfpc.in';
    const portalUrl = `${appUrl}/staff/daily-report`;

    const usersSnap = await adminDb
      .collection(ERP_COLLECTIONS.employees)
      .where('role', '==', 'staff')
      .where('accountStatus', '==', 'active')
      .get();
    const staffMembers = usersSnap.docs.map((doc: any) => doc.data() as UserProfile);
    results.checkedStaffCount = staffMembers.length;

    const [fieldReportsSnap, reportsSnap, leavesSnap] = await Promise.all([
      adminDb.collection(ERP_COLLECTIONS.fieldReports).where('reportDate', '==', targetDate).get(),
      adminDb.collection(ERP_COLLECTIONS.dailyReports).where('reportDate', '==', targetDate).get(),
      adminDb
        .collection(ERP_COLLECTIONS.leaveRecords)
        .where('approvalStatus', '==', 'approved')
        .where('endDate', '>=', targetDate)
        .get(),
    ]);

    const submittedStaffUids = new Set<string>();
    fieldReportsSnap.docs.forEach((doc: any) => {
      const r = doc.data() as FieldReport;
      if (r.staffUid && SUBMITTED_STATUSES.has(r.status)) submittedStaffUids.add(r.staffUid);
    });
    reportsSnap.docs.forEach((doc: any) => {
      const r = doc.data() as DailyReport;
      if (r.staffUid && SUBMITTED_STATUSES.has(r.status)) submittedStaffUids.add(r.staffUid);
    });

    const onLeaveStaffUids = new Set<string>();
    leavesSnap.docs.forEach((doc: any) => {
      const l = doc.data();
      if (l.startDate <= targetDate && l.endDate >= targetDate) {
        onLeaveStaffUids.add(l.staffUid);
      }
    });

    for (const staff of staffMembers) {
      if (submittedStaffUids.has(staff.uid) || onLeaveStaffUids.has(staff.uid)) {
        results.skippedCount++;
        continue;
      }

      const idempotencyKey = `reminder_${staff.uid}_${targetDate}_attempt_1`;
      const reminderRef = adminDb.collection(ERP_COLLECTIONS.reminderLogs).doc(idempotencyKey);
      const existingReminder = await reminderRef.get();

      if (existingReminder.exists) {
        const escalationKey = `escalation_${staff.uid}_${targetDate}`;
        const escalationRef = adminDb.collection(ERP_COLLECTIONS.reminderLogs).doc(escalationKey);
        const existingEscalation = await escalationRef.get();

        if (!existingEscalation.exists && staff.reportingManagerUid) {
          const managerDoc = await adminDb.collection(ERP_COLLECTIONS.employees).doc(staff.reportingManagerUid).get();
          if (managerDoc.exists) {
            const manager = managerDoc.data() as UserProfile;
            const { subject, html } = getManagerEscalationEmail({
              managerName: manager.fullName,
              staffName: staff.fullName,
              employeeId: staff.employeeId,
              reportDate: targetDate,
              portalUrl: `${appUrl}/missing-reports`,
            });

            await sendEmail({
              to: manager.email,
              subject,
              html,
              emailType: 'manager_escalation',
              staffUid: staff.uid,
            });

            const escalationLog: ReminderLog = {
              id: escalationKey,
              staffUid: staff.uid,
              staffName: staff.fullName,
              staffEmail: staff.email,
              reportDate: targetDate,
              reminderType: 'manager_escalation',
              attemptNumber: 2,
              idempotencyKey: escalationKey,
              status: 'sent',
              sentAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
            };
            await escalationRef.set(escalationLog);
            results.escalationsSent++;
          }
        } else {
          results.skippedCount++;
        }
        continue;
      }

      const { subject, html } = getDailyReminderEmail({
        recipientName: staff.fullName,
        reportDate: targetDate,
        deadlineTime: '07:00 PM',
        portalUrl,
      });

      const emailResult = await sendEmail({
        to: staff.email,
        subject,
        html,
        emailType: 'daily_reminder',
        staffUid: staff.uid,
      });

      const reminderLog: ReminderLog = {
        id: idempotencyKey,
        staffUid: staff.uid,
        staffName: staff.fullName,
        staffEmail: staff.email,
        reportDate: targetDate,
        reminderType: 'initial',
        attemptNumber: 1,
        idempotencyKey,
        status: emailResult.success ? 'sent' : 'failed',
        sentAt: new Date().toISOString(),
        errorMessage: emailResult.error || undefined,
        createdAt: new Date().toISOString(),
      };

      await reminderRef.set(reminderLog);

      if (emailResult.success) {
        results.remindersSent++;
      } else {
        results.errors.push(`Failed for ${staff.email}: ${emailResult.error}`);
      }
    }

    return { success: true, ...results };
  } catch (err: any) {
    console.error('processAutomaticMissingReportReminders error:', err);
    return { success: false, error: err.message, ...results };
  }
}
