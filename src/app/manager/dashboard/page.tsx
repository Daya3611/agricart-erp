'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  FileText,
  Clock,
  AlertTriangle,
  RefreshCw,
  Building2,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { DashboardStats, DailyReport, UserProfile } from '@/types';
import { VertixWelcomeHeader } from '@/components/dashboard/VertixWelcomeHeader';
import { VertixBalanceCard } from '@/components/dashboard/VertixBalanceCard';
import { VertixStatGrid } from '@/components/dashboard/VertixStatGrid';
import { VertixIncomeChart } from '@/components/dashboard/VertixIncomeChart';
import { VertixRecentActivities } from '@/components/dashboard/VertixRecentActivities';
import { Button } from '@/components/ui/button';
import { ReportReviewModal } from '@/components/reports/ReportReviewModal';

export default function ManagerDashboardPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [teamReports, setTeamReports] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<DailyReport | null>(null);

  const [error, setError] = useState<string | null>(null);

  const loadManagerData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sessRes, repRes, statsRes] = await Promise.all([
        fetch('/api/auth/session'),
        fetch('/api/reports'),
        fetch('/api/analytics'),
      ]);

      const [sessData, repData, statsData] = await Promise.all([
        sessRes.json(),
        repRes.json(),
        statsRes.json(),
      ]);

      if (sessData.authenticated) setUser(sessData.user);
      if (repData.reports) setTeamReports(repData.reports);
      if (statsData.stats) setStats(statsData.stats);
    } catch (err) {
      console.error('Failed to load manager dashboard data:', err);
      setError('Failed to load team dashboard metrics. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadManagerData();
  }, []);

  const pendingReviews = teamReports.filter(
    (r) => r.status === 'submitted' || r.status === 'under_review' || r.status === 'resubmitted'
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <VertixWelcomeHeader
          user={user}
          subtitle={`Department Operations & Team Supervision • ${user?.departmentName || 'Field Operations'}`}
        />

        <div className="flex items-center gap-2 shrink-0">
          <Link href="/manager/reports">
            <Button size="sm">
              <FileText className="h-3.5 w-3.5" /> Review Queue ({pendingReviews.length})
            </Button>
          </Link>
          <Button
            onClick={loadManagerData}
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
        {/* Column 1: Department Output & Targets (4 cols) */}
        <div className="lg:col-span-4 w-full">
          <VertixBalanceCard
            role="manager"
            user={user}
            stats={stats}
            reports={teamReports}
          />
        </div>

        {/* Column 2: 2x2 Metric Cards (Highlight Gradient + 3 White) (4 cols) */}
        <div className="lg:col-span-4 w-full">
          <VertixStatGrid role="admin" stats={stats} />
        </div>

        {/* Column 3: Department Reporting Analytics Dual-Bar Chart (4 cols) */}
        <div className="lg:col-span-4 w-full">
          <VertixIncomeChart
            title="Team Activity"
            subtitle="Weekly report submissions vs missing reports"
            legendSeries1="Submitted"
            legendSeries2="Missing"
            data={(stats?.weeklyTrends || []).map((w) => ({
              label: w.date,
              series1: w.submitted,
              series2: w.missing,
            }))}
            loading={loading}
          />
        </div>
      </div>

      {/* 3. Bottom Row: Recent Team Activities Data Table */}
      <VertixRecentActivities
        reports={teamReports}
        loading={loading}
        onSelectReport={(report) => setSelectedReport(report)}
      />

      {/* 4. Manager Quick Action Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Link href="/manager/reports" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#EEF4FF] dark:bg-[#17253D] text-[#1D60C9] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Pending Reviews</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{pendingReviews.length} to inspect</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/manager/staff" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Assigned Staff</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{stats?.totalActiveStaff ?? 0} members</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/manager/leaves" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#FEF7E8] dark:bg-[#2F2415] text-[#D99A28] dark:text-[#FBBF24] flex items-center justify-center shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Team Leaves</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{stats?.onLeaveToday ?? 0} on leave</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>

        <Link href="/admin/reports/monthly" className="block">
          <div className="p-3.5 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors flex items-center justify-between gap-2 shadow-2xs group">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-muted text-foreground flex items-center justify-center shrink-0">
                <Building2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-card-foreground block truncate">Monthly Report</span>
                <span className="text-[11px] text-muted-foreground">Monthly Summary</span>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          </div>
        </Link>
      </div>

      {/* 5. Report Review Modal */}
      {selectedReport && user && (
        <ReportReviewModal
          report={selectedReport}
          open={!!selectedReport}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedReport(null);
              loadManagerData();
            }
          }}
          currentUser={user}
          onRefresh={loadManagerData}
        />
      )}
    </div>
  );
}
