'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  Plus,
  Users,
  Building2,
  Clock,
  BarChart3,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  CalendarOff,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { DashboardStats, DailyReport, FilterParams, Department, Center, UserProfile } from '@/types';
import { VertixWelcomeHeader } from '@/components/dashboard/VertixWelcomeHeader';
import { VertixBalanceCard } from '@/components/dashboard/VertixBalanceCard';
import { VertixStatGrid } from '@/components/dashboard/VertixStatGrid';
import { VertixIncomeChart, ChartDataPoint } from '@/components/dashboard/VertixIncomeChart';
import { VertixRecentActivities } from '@/components/dashboard/VertixRecentActivities';
import { AnalyticsCharts } from '@/components/dashboard/AnalyticsCharts';
import { Button } from '@/components/ui/button';
import { ReportReviewModal } from '@/components/reports/ReportReviewModal';
import { exportReportsToCSV } from '@/lib/utils/export-utils';

export default function AdminDashboardPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [centers, setCenters] = useState<Center[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeepAnalytics, setShowDeepAnalytics] = useState(false);

  const [filters, setFilters] = useState<FilterParams>({
    datePreset: 'today',
    departmentId: '',
    centerId: '',
    status: 'all',
    searchQuery: '',
  });

  const [selectedReport, setSelectedReport] = useState<DailyReport | null>(null);

  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      if (filters.departmentId) queryParams.append('departmentId', filters.departmentId);
      if (filters.centerId) queryParams.append('centerId', filters.centerId);
      if (filters.status && filters.status !== 'all') queryParams.append('status', filters.status);

      const [sessRes, deptsRes, centersRes, repRes, statsRes] = await Promise.all([
        fetch('/api/auth/session'),
        fetch('/api/departments'),
        fetch('/api/centers'),
        fetch(`/api/reports?${queryParams.toString()}`),
        fetch('/api/analytics'),
      ]);

      const [sessData, deptsData, centersData, repData, statsData] = await Promise.all([
        sessRes.json(),
        deptsRes.json(),
        centersRes.json(),
        repRes.json(),
        statsRes.json(),
      ]);

      if (sessData.authenticated) setUser(sessData.user);
      if (deptsData.departments) setDepartments(deptsData.departments);
      if (centersData.centers) setCenters(centersData.centers);
      if (repData.reports) setReports(repData.reports);
      if (statsData.stats) setStats(statsData.stats);
    } catch (err) {
      console.error('Error loading admin dashboard data:', err);
      setError('Unable to load some dashboard metrics. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters.departmentId, filters.centerId, filters.status]);

  // Map real weekly trends to chart
  const weeklyChartData: ChartDataPoint[] = (stats?.weeklyTrends || []).map((w) => ({
    label: w.date,
    series1: w.submitted,
    series2: w.missing,
  }));

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <VertixWelcomeHeader
          user={user}
          subtitle="Administrator • Organization Overview & Operational Compliance"
        />

        {/* Action Buttons: Add Staff & Refresh */}
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/admin/staff">
            <Button size="sm">
              <Plus className="h-3.5 w-3.5" /> Add Staff
            </Button>
          </Link>
          <Button
            onClick={loadData}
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

      {/* 2. Vertix 3-Column / Asymmetric Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Column 1: Field Operations Overview & Daily Submission Compliance */}
        <div className="lg:col-span-4 w-full">
          <VertixBalanceCard
            role="admin"
            user={user}
            stats={stats}
            departments={departments}
            centers={centers}
            reports={reports}
            onExport={() => exportReportsToCSV(reports)}
          />
        </div>

        {/* Column 2: 2x2 Metric Cards (Total Employees, Reports Awaiting Review, Corrections Pending, Approved Reports) */}
        <div className="lg:col-span-4 w-full">
          <VertixStatGrid role="admin" stats={stats} />
        </div>

        {/* Column 3: Submission Activity Dual-Bar Chart */}
        <div className="lg:col-span-4 w-full">
          <VertixIncomeChart
            title="Submission Activity"
            subtitle="Weekly report submissions vs missing reports"
            legendSeries1="Submitted"
            legendSeries2="Missing"
            data={weeklyChartData}
            loading={loading}
          />
        </div>
      </div>

      {/* 3. Bottom Row: Recent Activities Data Table */}
      <VertixRecentActivities
        reports={reports}
        loading={loading}
        onSelectReport={(report) => setSelectedReport(report)}
      />

      {/* 4. Admin Operations Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <Link href="/admin/staff" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Manage Employees</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{stats?.totalActiveStaff ?? 0} active</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/admin/pending-reviews" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#EEF4FF] dark:bg-[#172554]/40 text-[#1D60C9] dark:text-[#60a5fa] flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Review Reports</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{stats?.awaitingApprovalCount ?? 0} to review</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/admin/departments" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-muted text-foreground flex items-center justify-center shrink-0">
                <Building2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Depts &amp; Centers</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{departments.length} Depts • {centers.length} Hubs</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/admin/leaves" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#FEF7E8] dark:bg-[#451a03]/40 text-[#D99A28] dark:text-[#fbbf24] flex items-center justify-center shrink-0">
                <CalendarOff className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Manage Leaves</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{stats?.onLeaveToday ?? 0} on leave</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/admin/reports/monthly" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Monthly Reports</span>
                <span className="text-[11px] text-muted-foreground">Audit &amp; Archive</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/admin/analytics" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-muted text-foreground flex items-center justify-center shrink-0">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Analytics</span>
                <span className="text-[11px] text-muted-foreground">Full Insights</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>
      </div>

      {/* 5. Deep Breakdown & Department Compliance Analytics */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowDeepAnalytics(!showDeepAnalytics)}
          className="flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg hover:bg-card border border-transparent hover:border-border transition-colors cursor-pointer"
        >
          <BarChart3 className="h-4 w-4 text-primary" />
          <span>{showDeepAnalytics ? 'Hide Detailed Department Analytics' : 'Show Detailed Department & Center Completion Rates'}</span>
          {showDeepAnalytics ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {showDeepAnalytics && stats && (
          <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <AnalyticsCharts stats={stats} />
          </div>
        )}
      </div>

      {/* 6. Report Review Modal */}
      {selectedReport && user && (
        <ReportReviewModal
          report={selectedReport}
          open={!!selectedReport}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedReport(null);
              loadData();
            }
          }}
          currentUser={user}
          onRefresh={loadData}
        />
      )}
    </div>
  );
}
