'use client';

import React from 'react';
import Link from 'next/link';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Building2,
  MapPin,
  Calendar,
  Users,
  ArrowUpRight,
  FileEdit,
  ArrowRight,
  ShieldCheck,
  LogIn,
  LogOut,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DashboardStats, Center, Department, DailyReport, UserProfile, AttendanceSession, StaffWorkStats } from '@/types';

interface VertixBalanceCardProps {
  role?: 'admin' | 'staff' | 'manager';
  user?: UserProfile | null;
  stats?: DashboardStats | null;
  departments?: Department[];
  centers?: Center[];
  reports?: DailyReport[];
  todayReport?: DailyReport | null;
  todayLeave?: any | null;
  attendanceSession?: AttendanceSession | null;
  staffStats?: StaffWorkStats | null;
  statsLoading?: boolean;
  onAttendanceClick?: () => void;
  deadline?: string;
  onQuickAction?: () => void;
  onExport?: () => void;
}

export function VertixBalanceCard({
  role = 'admin',
  user,
  stats,
  departments = [],
  centers = [],
  reports = [],
  todayReport,
  todayLeave,
  attendanceSession,
  staffStats,
  statsLoading = false,
  onAttendanceClick,
  deadline = '07:00 PM IST',
  onQuickAction,
  onExport,
}: VertixBalanceCardProps) {
  const isStaff = role === 'staff';

  if (isStaff) {
    // Staff Employee Calculations (Strictly real data)
    const totalReportsCount = reports.length;
    const workingDaysMonth = staffStats?.workingDaysScheduled || 26;
    const progressPercent = Math.min(100, Math.round((totalReportsCount / workingDaysMonth) * 100));

    // Determine today's real status
    let statusLabel = 'Report Pending';
    let statusBadgeColor = 'bg-[#FEF7E8] text-[#D99A28] dark:bg-[#451a03]/30 dark:text-[#fbbf24]';
    let statusDotColor = 'bg-[#D99A28]';

    if (todayReport) {
      if (todayReport.status === 'approved') {
        statusLabel = 'Report Approved';
        statusBadgeColor = 'bg-[#E8F5EC] text-[#228B4E] dark:bg-[#183323] dark:text-[#4ade80]';
        statusDotColor = 'bg-[#228B4E]';
      } else if (todayReport.status === 'draft') {
        statusLabel = 'Draft Saved';
        statusBadgeColor = 'bg-[#FEF7E8] text-[#D99A28] dark:bg-[#451a03]/30 dark:text-[#fbbf24]';
        statusDotColor = 'bg-[#D99A28]';
      } else if (
        todayReport.status === 'correction_requested' ||
        todayReport.status === 'edit_requested'
      ) {
        statusLabel = 'Correction Required';
        statusBadgeColor = 'bg-[#FDF1F1] text-[#DC5252] dark:bg-[#450a0a]/30 dark:text-[#f87171]';
        statusDotColor = 'bg-[#DC5252]';
      } else {
        statusLabel = 'Submitted & In Review';
        statusBadgeColor = 'bg-[#EEF4FF] text-[#1D60C9] dark:bg-[#172554]/30 dark:text-[#60a5fa]';
        statusDotColor = 'bg-[#1D60C9]';
      }
    } else if (todayLeave) {
      statusLabel = 'On Approved Leave';
      statusBadgeColor = 'bg-[#EEF4FF] text-[#1D60C9] dark:bg-[#172554]/30 dark:text-[#60a5fa]';
      statusDotColor = 'bg-[#1D60C9]';
    }

    const isAttendanceActive =
      attendanceSession?.status === 'active' || attendanceSession?.attendanceStatus === 'active';
    const isAttendanceClosed =
      attendanceSession?.status === 'closed' ||
      attendanceSession?.attendanceStatus === 'closed' ||
      attendanceSession?.attendanceStatus === 'system_closed';

    const handleAttendanceAction = () => {
      if (onAttendanceClick) {
        onAttendanceClick();
      } else {
        const card = document.getElementById('attendance-card');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    };

    return (
      <div className="space-y-4">
        {/* Main Employee Operational Card */}
        <Card className="p-5 sm:p-6 rounded-xl">
          <div className="space-y-4">
            {/* Top Row: Metric Label & Status Pill */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-medium text-muted-foreground">
                Today&apos;s Overview
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${statusBadgeColor}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusDotColor}`} />
                {statusLabel}
              </span>
            </div>

            {/* Primary Status & Deadline */}
            <div className="space-y-1.5">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                {todayReport?.status === 'approved'
                  ? 'Completed'
                  : todayReport?.status === 'draft'
                    ? 'Draft'
                    : todayReport
                      ? 'Submitted'
                      : todayLeave
                        ? 'On Leave'
                        : 'Pending'}
              </div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-primary-light border border-[#CDE7D4] dark:border-[#1F3D2A] text-primary text-[11px] font-semibold tabular-nums">
                <Clock className="h-3 w-3 shrink-0" />
                <span>Daily deadline: {deadline}</span>
              </div>
            </div>

            {/* Action Buttons: Submit Report & Attendance Login / Logout */}
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2.5 pt-1">
              <Link href="/staff/daily-report" className="w-full">
                <Button className="w-full bg-[#252923] dark:bg-primary hover:bg-[#176638] text-white font-semibold text-xs h-9 rounded-lg flex items-center justify-center gap-1.5">
                  <FileEdit className="h-3.5 w-3.5 shrink-0" />
                  <span>Submit Report</span>
                </Button>
              </Link>
              <Button
                type="button"
                variant="outline"
                onClick={handleAttendanceAction}
                disabled={isAttendanceClosed}
                className={`w-full font-semibold text-xs h-9 rounded-lg flex items-center justify-center gap-1.5 ${isAttendanceActive
                  ? 'border-rose-300 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                  : isAttendanceClosed
                    ? 'opacity-60 bg-muted/50 cursor-not-allowed text-muted-foreground'
                    : 'border-border text-foreground hover:bg-[#E8F5EC] hover:text-[#228B4E] hover:border-[#CDE7D4]'
                  }`}
              >
                {isAttendanceClosed ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#228B4E] shrink-0" />
                    <span>Day Completed</span>
                  </>
                ) : isAttendanceActive ? (
                  <>
                    <LogOut className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                    <span>Logout</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-3.5 w-3.5 text-[#228B4E] shrink-0" />
                    <span>Login</span>
                  </>
                )}
              </Button>
            </div>

            {/* Employee Daily & Monthly Statistics */}
            <div className="pt-3 border-t border-border space-y-2.5">
              <div className="text-[11px] font-semibold text-muted-foreground">
                Work &amp; Activity Statistics
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* Mini Card 1: Today's Activities */}
                <div className="p-2.5 rounded-lg bg-muted/60 border border-border space-y-0.5 min-w-0">
                  <div className="text-[11px] font-medium text-muted-foreground truncate" title="Activities Today">
                    Activities Today
                  </div>
                  <div className="text-lg font-bold text-foreground tracking-tight truncate tabular-nums">
                    {statsLoading ? '--' : staffStats?.todayActivitiesFormatted || '00'}
                  </div>
                  <span className="inline-block text-[10px] font-medium text-primary truncate">
                    Completed
                  </span>
                </div>

                {/* Mini Card 2: Monthly Working Days */}
                <div className="p-2.5 rounded-lg bg-muted/60 border border-border space-y-0.5 min-w-0">
                  <div className="text-[11px] font-medium text-muted-foreground truncate" title="Working Days">
                    Working Days
                  </div>
                  <div className="text-base sm:text-lg font-bold text-foreground tracking-tight truncate tabular-nums">
                    {statsLoading ? '--' : staffStats?.workingDaysFormatted || '0 / 26'}
                  </div>
                  <span className="inline-block text-[10px] font-medium text-primary truncate">
                    Attended / Sched
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Reporting Deadline & Monthly Submission Progress */}
        <Card className="p-4 sm:p-5 rounded-xl">
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-foreground">
              Reporting Deadline &amp; Status
            </div>

            {/* Progress Bar */}
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-[width] duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Lower Values */}
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="font-semibold text-foreground">
                {totalReportsCount}{' '}
                <span className="text-muted-foreground font-normal">submitted out of</span>
              </span>
              <span className="font-semibold text-foreground">
                {workingDaysMonth} working days
              </span>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // Admin / Manager View (Strictly real data)
  const submissionRate = stats?.dailySubmissionRate ?? 0;
  const submittedToday = stats?.reportsSubmittedToday ?? 0;
  const expectedToday = stats?.reportsExpectedToday ?? 0;
  const deptCount = departments.length;
  const centerCount = centers.length;
  const onLeaveCount = stats?.onLeaveToday ?? 0;

  return (
    <div className="space-y-4">
      {/* Main Total Operations Card */}
      <Card className="p-5 sm:p-6 rounded-xl">
        <div className="space-y-4">
          {/* Top Row: Metric Label & Cycle Pill */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Daily Field Operations
            </span>
            <span className="px-2 py-0.5 rounded-md bg-muted border border-border text-[11px] font-medium text-foreground">
              Today&apos;s Cycle
            </span>
          </div>

          {/* Primary Rate & Compliance Indicator */}
          <div className="space-y-1.5">
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {submissionRate}%
            </div>
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-light border border-[#CDE7D4] dark:border-[#1F3D2A] text-primary text-[11px] font-semibold tabular-nums">
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              <span>
                {submittedToday} of {expectedToday} reports submitted
              </span>
            </div>
          </div>

          {/* Action Buttons: Review Reports & Manage Staff */}
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2.5 pt-1">
            <Link href={role === 'manager' ? '/manager/reports' : '/admin/pending-reviews'} className="w-full">
              <Button className="w-full bg-[#252923] dark:bg-primary hover:bg-[#176638] text-white font-semibold text-xs h-9 rounded-lg flex items-center justify-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Review Reports</span>
              </Button>
            </Link>
            <Link href={role === 'manager' ? '/manager/staff' : '/admin/staff'} className="w-full">
              <Button
                variant="outline"
                className="w-full font-semibold text-xs h-9 rounded-lg flex items-center justify-center gap-1.5"
              >
                <Users className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>{role === 'manager' ? 'Team Roster' : 'Manage Employees'}</span>
              </Button>
            </Link>
          </div>

          {/* Mini Cards Breakdown: Departments, Centers, Leaves */}
          <div className="border-t border-border pt-3 mt-1 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold text-muted-foreground">
                Operational Hubs
              </h3>
              <span className="text-[10px] text-muted-foreground">
                Organization Overview
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 min-w-0">
              {/* Departments */}
              <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-2.5 flex flex-col justify-between gap-1.5">
                <div className="text-[11px] font-medium text-muted-foreground leading-tight truncate">
                  Departments
                </div>
                <div className="text-lg font-bold text-foreground leading-none tabular-nums">
                  {deptCount}
                </div>
                <div className="text-[10px] font-medium text-primary leading-tight">
                  Active
                </div>
              </div>

              {/* Centers */}
              <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-2.5 flex flex-col justify-between gap-1.5">
                <div className="text-[11px] font-medium text-muted-foreground leading-tight truncate">
                  Centers
                </div>
                <div className="text-lg font-bold text-foreground leading-none tabular-nums">
                  {centerCount}
                </div>
                <div className="text-[10px] font-medium text-primary leading-tight">
                  Active
                </div>
              </div>

              {/* Staff on Leave */}
              <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-2.5 flex flex-col justify-between gap-1.5">
                <div className="text-[11px] font-medium text-muted-foreground leading-tight truncate">
                  On Leave
                </div>
                <div className="text-lg font-bold text-foreground leading-none tabular-nums">
                  {onLeaveCount}
                </div>
                <div className="text-[10px] font-medium text-muted-foreground leading-tight">
                  Authorized
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Daily Submission Compliance Card */}
      <Card className="p-4 sm:p-5 rounded-xl">
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-foreground">
            Daily Submission Compliance
          </div>

          <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-[width] duration-300"
              style={{ width: `${Math.min(100, Math.max(0, submissionRate))}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="font-semibold text-foreground">
              {submittedToday}{' '}
              <span className="text-muted-foreground font-normal">submitted out of</span>
            </span>
            <span className="font-semibold text-foreground">
              {expectedToday} expected
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
