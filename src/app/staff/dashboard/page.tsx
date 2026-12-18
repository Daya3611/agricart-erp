'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  PlusCircle,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  CalendarOff,
  User,
  CalendarDays,
  FileEdit,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  BarChart3,
  Play,
  Square,
} from 'lucide-react';
import { DailyReport, UserProfile, AttendanceSession, StaffWorkStats } from '@/types';
import { VertixWelcomeHeader } from '@/components/dashboard/VertixWelcomeHeader';
import { VertixBalanceCard } from '@/components/dashboard/VertixBalanceCard';
import { VertixStatGrid } from '@/components/dashboard/VertixStatGrid';
import { VertixIncomeChart, ChartDataPoint } from '@/components/dashboard/VertixIncomeChart';
import { VertixRecentActivities } from '@/components/dashboard/VertixRecentActivities';
import { Button } from '@/components/ui/button';
import { ReportReviewModal } from '@/components/reports/ReportReviewModal';
import { getTodayDateString } from '@/lib/utils/date-utils';
import { isActivityInProgress } from '@/lib/utils/field-activity-calculations';
import { StaffDashboardAttendanceCard } from '@/components/attendance/StaffDashboardAttendanceCard';

export default function StaffDashboardPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [todayReport, setTodayReport] = useState<DailyReport | null>(null);
  const [todayLeave, setTodayLeave] = useState<any | null>(null);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [attendanceSession, setAttendanceSession] = useState<AttendanceSession | null>(null);
  const [staffStats, setStaffStats] = useState<StaffWorkStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<DailyReport | null>(null);

  const todayStr = getTodayDateString();

  const loadStaffData = async () => {
    setLoading(true);
    setStatsLoading(true);
    setError(null);
    try {
      const [sessRes, repRes, leavesRes, attRes, statsRes] = await Promise.all([
        fetch('/api/auth/session'),
        fetch('/api/reports'),
        fetch('/api/leaves'),
        fetch('/api/attendance/current').catch(() => null),
        fetch('/api/staff/stats').catch(() => null),
      ]);

      const [sessData, repData, leavesData] = await Promise.all([
        sessRes.json(),
        repRes.json(),
        leavesRes.json(),
      ]);

      if (sessData.authenticated) setUser(sessData.user);

      if (repData.reports) {
        setReports(repData.reports);
        const foundToday = repData.reports.find(
          (r: DailyReport) => r.reportDate === todayStr
        );
        if (foundToday) setTodayReport(foundToday);
      }

      if (leavesData.leaves) {
        const activeLeave = leavesData.leaves.find(
          (l: any) =>
            l.approvalStatus === 'approved' &&
            l.startDate <= todayStr &&
            l.endDate >= todayStr
        );
        if (activeLeave) setTodayLeave(activeLeave);
      }

      if (attRes && attRes.ok) {
        const attData = await attRes.json().catch(() => null);
        if (attData?.success) {
          setAttendanceSession(attData.session);
        }
      }

      if (statsRes && statsRes.ok) {
        const statsData = await statsRes.json().catch(() => null);
        if (statsData?.success && statsData.stats) {
          setStaffStats(statsData.stats);
        }
      }
    } catch (err) {
      console.error('Failed to load staff dashboard data:', err);
      setError('Unable to load latest dashboard records. Please try refreshing.');
    } finally {
      setLoading(false);
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    loadStaffData();
  }, [todayStr]);

  // Authenticated user summary metrics (Strictly from real database records)
  const draftReports = reports.filter((r) => r.status === 'draft');
  const awaitingReviewReports = reports.filter(
    (r) =>
      r.status === 'submitted' ||
      r.status === 'under_review' ||
      r.status === 'resubmitted'
  );
  const correctionsRequired = reports.filter(
    (r) =>
      r.status === 'correction_requested' || r.status === 'edit_requested'
  );
  const approvedReports = reports.filter((r) => r.status === 'approved');

  // Compute monthly activity trends from actual database records
  const monthlyActivityData: ChartDataPoint[] = (() => {
    const now = new Date();
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    const dataPoints: ChartDataPoint[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const prefix = `${yyyy}-${mm}`;
      const monthLabel = monthNames[d.getMonth()];

      const monthReports = reports.filter(
        (r) => r.reportDate && r.reportDate.startsWith(prefix)
      );
      const approved = monthReports.filter((r) => r.status === 'approved').length;
      const submitted = monthReports.filter(
        (r) =>
          r.status === 'submitted' ||
          r.status === 'under_review' ||
          r.status === 'resubmitted'
      ).length;

      dataPoints.push({
        label: monthLabel,
        series1: approved,
        series2: submitted,
      });
    }

    return dataPoints;
  })();

  // Today's Status Banner (Shows real status, deadline, and direct action)
  const renderTodayActionBanner = () => {
    // 1. Check if there's an ongoing in-progress field activity
    const activitiesList = Array.isArray((todayReport as any)?.fieldActivities)
      ? (todayReport as any).fieldActivities
      : Array.isArray((todayReport as any)?.activities)
        ? (todayReport as any).activities
        : [];
    const inProgressActivity = activitiesList.find((a: any) => isActivityInProgress(a));
    if (inProgressActivity) {
      return (
        <div className="p-4 sm:p-5 rounded-xl bg-emerald-50/90 dark:bg-[#132B1C] border border-emerald-300 dark:border-[#1E4A2E] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-2xs">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold border border-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Active Field Activity In Progress
            </span>
            <h2 className="text-base font-bold text-foreground">
              Activity #{inProgressActivity.slotNumber}: {inProgressActivity.activityNameLabel || inProgressActivity.activityName?.replace(/_/g, ' ')}
            </h2>
            <p className="text-xs text-muted-foreground">
              Started at {inProgressActivity.activityStartAt ? new Date(inProgressActivity.activityStartAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : 'recently'}. Field activities continue until completed.
            </p>
          </div>
          <Link href={todayReport ? `/staff/daily-report?id=${todayReport.id}` : '/staff/daily-report'} className="w-full md:w-auto shrink-0">
            <Button className="w-full md:w-auto bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs h-9 px-4 rounded-lg">
              <Square className="h-3.5 w-3.5 fill-white" /> Continue &amp; End Activity
            </Button>
          </Link>
        </div>
      );
    }

    if (!todayReport) {
      if (todayLeave) {
        return (
          <div className="p-4 sm:p-5 rounded-xl bg-[#EEF4FF] dark:bg-[#152338] border border-[#D4E4FC] dark:border-[#1D3C63] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-2xs">
            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#D4E4FC] dark:bg-[#1D60C9]/25 text-[#1D60C9] dark:text-[#60A5FA] text-xs font-semibold mb-1">
                On Approved Leave Today
              </span>
              <h2 className="text-base font-bold text-foreground">
                Authorized {todayLeave.leaveType.toUpperCase()} leave ({todayStr})
              </h2>
              <p className="text-xs text-muted-foreground">
                Leave duration: <span className="font-semibold text-foreground tabular-nums">{todayLeave.daysCount} day(s)</span>. Exempt from submitting a daily report today.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link href="/staff/leaves">
                <Button variant="outline" size="sm">
                  <CalendarOff className="h-4 w-4" /> View My Leaves
                </Button>
              </Link>
            </div>
          </div>
        );
      }

      return (
        <div className="p-4 sm:p-5 rounded-xl bg-card border border-border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-2xs">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#FEF7E8] dark:bg-[#D99A28]/20 text-[#D99A28] dark:text-[#FBBF24] text-xs font-semibold tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D99A28] dark:bg-[#FBBF24]" />
              Today&apos;s Report Pending ({todayStr})
            </span>
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              Submit today&apos;s field activity report
            </h2>
            <p className="text-xs text-muted-foreground">
              Daily submission deadline is <span className="font-semibold text-primary">07:00 PM IST</span>. Log visited farmers, activities, and photo evidence.
            </p>
          </div>
          <Link href="/staff/daily-report" className="w-full md:w-auto shrink-0">
            <Button className="w-full md:w-auto" size="default">
              <PlusCircle className="h-4 w-4" /> Submit Daily Report
            </Button>
          </Link>
        </div>
      );
    }

    if (todayReport.status === 'draft') {
      return (
        <div className="p-4 sm:p-5 rounded-xl bg-[#FEF7E8] dark:bg-[#2A2315] border border-[#F6E6C4] dark:border-[#4E3D1F] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-2xs">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-card text-[#D99A28] dark:text-[#FBBF24] text-xs font-semibold border border-border/40">
              Draft In Progress
            </span>
            <h2 className="text-base font-bold text-foreground">
              Unfinished draft for today ({todayStr})
            </h2>
            <p className="text-xs text-muted-foreground">
              Finish entering your field activities and submit before 07:00 PM IST.
            </p>
          </div>
          <Link href={`/staff/daily-report?id=${todayReport.id}`} className="w-full md:w-auto shrink-0">
            <Button className="w-full md:w-auto bg-[#D99A28] hover:bg-[#b8801d] text-white font-semibold text-xs h-9 px-4 rounded-lg">
              <FileEdit className="h-4 w-4" /> Continue Draft
            </Button>
          </Link>
        </div>
      );
    }

    if (
      todayReport.status === 'correction_requested' ||
      todayReport.status === 'edit_requested'
    ) {
      return (
        <div className="p-4 sm:p-5 rounded-xl bg-[#FDF1F1] dark:bg-[#2C1919] border border-[#F8D2D2] dark:border-[#4D2323] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-2xs">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-card text-[#DC5252] dark:text-[#F87171] text-xs font-semibold border border-border/40">
              Action Required: Reviewer Requested Correction
            </span>
            <h2 className="text-base font-bold text-foreground">
              Correction Requested on Today&apos;s Report
            </h2>
            <p className="text-xs text-muted-foreground">
              &quot;{todayReport.editRequest?.reason || todayReport.reviewComments || 'Please review and update field evidence.'}&quot;
            </p>
          </div>
          <Link href={`/staff/daily-report?id=${todayReport.id}`} className="w-full md:w-auto shrink-0">
            <Button variant="destructive" className="w-full md:w-auto">
              <RotateCcw className="h-4 w-4" /> Edit &amp; Resubmit
            </Button>
          </Link>
        </div>
      );
    }

    // Report already submitted / approved
    return (
      <div className="p-4 sm:p-5 rounded-xl bg-[#E8F5EC] dark:bg-[#132B1C] border border-[#CDE7D4] dark:border-[#1E4A2E] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-2xs">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-card text-[#228B4E] dark:text-[#34D399] text-xs font-semibold border border-border/40">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Report {todayReport.status === 'approved' ? 'Approved & Verified' : 'Submitted'}
          </span>
          <h2 className="text-base font-bold text-foreground">
            Today&apos;s report ({todayStr}) is on file
          </h2>
          <p className="text-xs text-muted-foreground">
            {todayReport.farmersVisited || 0} farmers visited • {(todayReport.activities || '').substring(0, 70)}
          </p>
        </div>
        <Button
          onClick={() => setSelectedReport(todayReport)}
          variant="outline"
          size="sm"
          className="border-[#CDE7D4] dark:border-[#1E4A2E] text-primary shrink-0"
        >
          View Report
        </Button>
      </div>
    );
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Welcome Section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <VertixWelcomeHeader
          user={user}
          subtitle={`Field Operations • ${user?.departmentName || 'Agricultural Operations'}`}
          employeeId={user?.employeeId}
          departmentName={user?.departmentName}
          centerName={user?.assignedCenterNames?.[0]}
          submissionDeadline="07:00 PM IST"
        />

        <div className="flex items-center gap-2 shrink-0">
          <Link href="/staff/daily-report">
            <Button size="sm">
              <PlusCircle className="h-3.5 w-3.5" /> New Report
            </Button>
          </Link>
          <Button
            onClick={loadStaffData}
            variant="outline"
            size="sm"
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-xs font-medium text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* 2. Today's Overview & Action Banner */}
      {renderTodayActionBanner()}

      {/* 3. Dashboard Attendance Card (Section 2) */}
      <div id="attendance-card" className="scroll-mt-6">
        <StaffDashboardAttendanceCard
          user={user}
          session={attendanceSession}
          loading={loading}
          onSessionChange={(s) => setAttendanceSession(s)}
        />
      </div>

      {/* 4. Vertix 3-Column Asymmetric Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Column 1: Today's Overview, Work Details, Deadline & Progress */}
        <div className="lg:col-span-4 w-full">
          <VertixBalanceCard
            role="staff"
            user={user}
            reports={reports}
            todayReport={todayReport}
            todayLeave={todayLeave}
            attendanceSession={attendanceSession}
            staffStats={staffStats}
            statsLoading={statsLoading}
            onAttendanceClick={() => {
              const el = document.getElementById('attendance-card');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }}
            deadline="07:00 PM IST"
          />
        </div>

        {/* Column 2: 2x2 Metric Cards (Approved, Awaiting Review, Corrections Required, Draft Reports) */}
        <div className="lg:col-span-4 w-full">
          <VertixStatGrid
            role="staff"
            approvedCount={approvedReports.length}
            awaitingCount={awaitingReviewReports.length}
            correctionsCount={correctionsRequired.length}
            draftCount={draftReports.length}
          />
        </div>

        {/* Column 3: Monthly Reporting Activity Dual-Bar Chart */}
        <div className="lg:col-span-4 w-full">
          <VertixIncomeChart
            title="Monthly Reporting Activity"
            subtitle="Your report submissions and approval history"
            legendSeries1="Approved"
            legendSeries2="Submitted"
            data={monthlyActivityData}
            loading={loading}
          />
        </div>
      </div>

      {/* 4. Bottom Row: Recent Activities Data Table */}
      <VertixRecentActivities
        reports={reports}
        loading={loading}
        onSelectReport={(report) => setSelectedReport(report)}
      />

      {/* 5. Staff Quick Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <Link href="/staff/report-history" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#EEF4FF] dark:bg-[#17253D] text-[#1D60C9] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">My Reports</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{reports.length} total</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/staff/leaves" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-muted text-foreground flex items-center justify-center shrink-0">
                <CalendarOff className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">My Leaves</span>
                <span className="text-[11px] text-muted-foreground">Requests</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/staff/reports/monthly" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Monthly Report</span>
                <span className="text-[11px] text-muted-foreground">Summary</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/staff/corrections" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#FEF7E8] dark:bg-[#2F2415] text-[#D99A28] dark:text-[#FBBF24] flex items-center justify-center shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Corrections</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{correctionsRequired.length} pending</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/staff/profile" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                <User className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">My Profile</span>
                <span className="text-[11px] text-muted-foreground truncate">Account</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>
      </div>

      {/* 6. Report Review Modal */}
      {selectedReport && user && (
        <ReportReviewModal
          report={selectedReport}
          open={!!selectedReport}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedReport(null);
              loadStaffData();
            }
          }}
          currentUser={user}
          onRefresh={loadStaffData}
        />
      )}
    </div>
  );
}
