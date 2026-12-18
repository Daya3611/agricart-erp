import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/auth/permissions';
import { fetchCollection, fetchDocument } from '@/lib/firebase/firestore';
import { ERP_COLLECTIONS } from '@/lib/firebase/collections';
import { getGlobalReportingSettings } from '@/lib/services/settings-service';
import { normalizeWorkingDayIndices } from '@/lib/utils/attendance-status';
import { getOperationalDateString, getOperationalYearMonth } from '@/lib/utils/date-utils';
import {
  isActivityCompleted,
  mergeDayActivities,
  deduplicateActivityRecords,
} from '@/lib/utils/field-activity-calculations';
import {
  AttendanceSession,
  FieldActivityRecord,
  FieldReport,
  WorkSchedule,
  UserProfile,
  StaffWorkStats,
} from '@/types';
import { handleCorsPreflight } from '@/lib/api/cors';

export const dynamic = 'force-dynamic';

export async function OPTIONS(req: Request) {
  return handleCorsPreflight(req);
}

export async function GET(req: Request) {
  try {
    const sessionUser = await requireAuthenticatedUser();
    const { searchParams } = new URL(req.url);

    let targetUid = sessionUser.uid;

    // Managers or Admins can optionally inspect a specific staff member's statistics
    if (sessionUser.role !== 'staff') {
      const paramUid = searchParams.get('staffUid') || searchParams.get('employeeUid');
      if (paramUid && paramUid !== sessionUser.uid) {
        if (sessionUser.role === 'manager') {
          const targetEmp = (await fetchDocument(ERP_COLLECTIONS.employees, paramUid)) as UserProfile | null;
          if (
            !targetEmp ||
            (sessionUser.departmentId && targetEmp.departmentId !== sessionUser.departmentId) ||
            (!targetEmp.assignedCenterIds?.some((c) => sessionUser.assignedCenterIds?.includes(c)) &&
              targetEmp.departmentId !== sessionUser.departmentId)
          ) {
            return NextResponse.json({ success: false, error: 'FORBIDDEN: Employee outside your managed scope.' }, { status: 403 });
          }
        }
        targetUid = paramUid;
      }
    }

    // Determine current month calendar boundaries in Asia/Kolkata timezone
    const { year, month } = getOperationalYearMonth();
    const todayStr = getOperationalDateString();
    const totalCalendarDays = new Date(year, month, 0).getDate();
    const monthStart = `${year}-${String(month).padStart(2, '0')}-01`;
    const monthEnd = `${year}-${String(month).padStart(2, '0')}-${String(totalCalendarDays).padStart(2, '0')}`;

    // 1. Fetch user profile, global settings & schedule in parallel
    const [employeeDoc, reportingConfig] = await Promise.all([
      fetchDocument(ERP_COLLECTIONS.employees, targetUid) as Promise<UserProfile | null>,
      getGlobalReportingSettings(),
    ]);

    let empSchedule: WorkSchedule | null = null;
    if (employeeDoc?.workScheduleId) {
      try {
        empSchedule = (await fetchDocument(
          ERP_COLLECTIONS.workSchedules,
          employeeDoc.workScheduleId
        )) as WorkSchedule | null;
      } catch {
        empSchedule = null;
      }
    }

    const workingDaysConfig = normalizeWorkingDayIndices(
      empSchedule?.workingDays,
      reportingConfig.workingDays || [1, 2, 3, 4, 5, 6]
    );
    const holidaysConfig = reportingConfig.holidays || [];

    // 2. Calculate scheduled working day denominator for the current month
    // Exclude weekly offs and public holidays
    let workingDaysScheduled = 0;
    for (let d = 1; d <= totalCalendarDays; d++) {
      const dayStr = String(d).padStart(2, '0');
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${dayStr}`;
      const dayDate = new Date(`${dateStr}T12:00:00Z`);
      const dayOfWeekIdx = dayDate.getUTCDay(); // 0 = Sunday, 1 = Monday...
      const isWeeklyOff = !workingDaysConfig.includes(dayOfWeekIdx);
      const isHoliday = holidaysConfig.some((h) => h.date === dateStr);
      if (!isWeeklyOff && !isHoliday) {
        workingDaysScheduled++;
      }
    }
    if (workingDaysScheduled <= 0) workingDaysScheduled = 26;

    // 3. Fetch attendance sessions and activities for the current month in parallel
    const [attendanceDocs, activityDocs, todayFieldReport] = await Promise.all([
      fetchCollection(ERP_COLLECTIONS.attendanceSessions, [
        { field: 'employeeUid', op: '==', value: targetUid },
        { field: 'date', op: '>=', value: monthStart },
        { field: 'date', op: '<=', value: monthEnd },
      ]) as Promise<AttendanceSession[]>,
      fetchCollection(ERP_COLLECTIONS.fieldActivities, [
        { field: 'staffUid', op: '==', value: targetUid },
        { field: 'reportDate', op: '>=', value: monthStart },
        { field: 'reportDate', op: '<=', value: monthEnd },
      ]) as Promise<FieldActivityRecord[]>,
      fetchDocument(
        ERP_COLLECTIONS.fieldReports,
        `field_rep_${targetUid}_${todayStr}`
      ).catch(() => null) as Promise<FieldReport | null>,
    ]);

    // 4. Calculate completed working days
    // Count days with valid attendance according to attendance rules, strictly excluding future dates
    const attendedDatesSet = new Set<string>();
    for (const session of attendanceDocs) {
      const sessionDate = session.date;
      if (sessionDate && sessionDate <= todayStr) {
        const hasLogin = Boolean(session.loginAt || session.loginTimestamp);
        const hasValidStatus = session.status === 'active' || session.status === 'closed';
        if (hasLogin || hasValidStatus) {
          attendedDatesSet.add(sessionDate);
        }
      }
    }
    const workingDaysAttended = attendedDatesSet.size;

    // 5. Calculate today's completed activities
    const standaloneToday = activityDocs.filter((a) => a.reportDate === todayStr);
    const mergedTodayActivities = mergeDayActivities(
      todayFieldReport?.activities || [],
      standaloneToday
    );
    const todayCompletedCount = mergedTodayActivities.filter((a) => isActivityCompleted(a)).length;

    // 6. Calculate monthly completed activities
    // Deduplicate monthly activity records by reportDate + slotNumber
    const uniqueMonthActivities = deduplicateActivityRecords(
      activityDocs,
      (a) => `${a.reportDate}_${Number(a.slotNumber) || 1}`
    );
    const monthlyCompletedFromDocs = uniqueMonthActivities.filter((a) => isActivityCompleted(a)).length;

    // Ensure any newly completed activity in today's report draft is accounted for if not yet in collection
    const todayCompletedInDocs = activityDocs.filter(
      (a) => a.reportDate === todayStr && isActivityCompleted(a)
    ).length;
    const additionalTodayCompleted = Math.max(0, todayCompletedCount - todayCompletedInDocs);
    const monthlyActivitiesCount = monthlyCompletedFromDocs + additionalTodayCompleted;

    const stats: StaffWorkStats = {
      todayActivitiesCount: todayCompletedCount,
      todayActivitiesFormatted: String(todayCompletedCount).padStart(2, '0'),
      workingDaysAttended,
      workingDaysScheduled,
      workingDaysFormatted: `${workingDaysAttended} / ${workingDaysScheduled}`,
      monthlyActivitiesCount,
    };

    return NextResponse.json({
      success: true,
      stats,
      month,
      year,
      today: todayStr,
    });
  } catch (err: any) {
    const status = err.message?.startsWith('UNAUTHORIZED') ? 401 : err.message?.startsWith('FORBIDDEN') ? 403 : 500;
    return NextResponse.json({ success: false, error: err.message }, { status });
  }
}

