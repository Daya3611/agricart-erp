'use client';

import React from 'react';
import {
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  AlertCircle,
  FileCheck2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { DashboardStats } from '@/types';

interface VertixStatGridProps {
  role?: 'admin' | 'staff' | 'manager';
  stats?: DashboardStats | null;
  // Staff counts
  draftCount?: number;
  awaitingCount?: number;
  correctionsCount?: number;
  approvedCount?: number;
}

export function VertixStatGrid({
  role = 'admin',
  stats,
  draftCount = 0,
  awaitingCount = 0,
  correctionsCount = 0,
  approvedCount = 0,
}: VertixStatGridProps) {
  const isStaff = role === 'staff';

  if (isStaff) {
    return (
      <div className="grid grid-cols-2 gap-3.5 h-full">
        {/* 1. Approved Reports */}
        <Card className="p-4 sm:p-5 rounded-xl border-l-4 border-l-primary flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Approved Reports
            </span>
            <FileCheck2 className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
          </div>

          <div className="space-y-1.5 mt-4">
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {approvedCount}
            </div>
            <p className="text-[11px] font-medium text-primary dark:text-[#4ade80]">
              Verified on file
            </p>
          </div>
        </Card>

        {/* 2. Awaiting Review */}
        <Card className="p-4 sm:p-5 rounded-xl flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Awaiting Review
            </span>
            <Clock className="h-4 w-4 text-[#1D60C9] dark:text-[#60a5fa] shrink-0" strokeWidth={1.75} />
          </div>

          <div className="space-y-1.5 mt-4">
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {awaitingCount}
            </div>
            <p className="text-[11px] font-medium text-[#1D60C9] dark:text-[#60a5fa]">
              Pending review
            </p>
          </div>
        </Card>

        {/* 3. Corrections Required */}
        <Card className="p-4 sm:p-5 rounded-xl flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Corrections Required
            </span>
            <AlertCircle className="h-4 w-4 text-[#DC5252] dark:text-[#f87171] shrink-0" strokeWidth={1.75} />
          </div>

          <div className="space-y-1.5 mt-4">
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {correctionsCount}
            </div>
            <p className="text-[11px] font-medium text-[#DC5252] dark:text-[#f87171]">
              {correctionsCount > 0 ? 'Action required' : 'None pending'}
            </p>
          </div>
        </Card>

        {/* 4. Draft Reports */}
        <Card className="p-4 sm:p-5 rounded-xl flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Draft Reports
            </span>
            <FileText className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} />
          </div>

          <div className="space-y-1.5 mt-4">
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {draftCount}
            </div>
            <p className="text-[11px] font-medium text-[#D99A28] dark:text-[#fbbf24]">
              Saved in progress
            </p>
          </div>
        </Card>
      </div>
    );
  }

  // Admin / Manager Operational Stats Grid
  const totalEmployees = stats?.totalActiveStaff ?? 0;
  const awaitingReview = stats?.awaitingApprovalCount ?? 0;
  const correctionsPending = stats?.correctionRequestedCount ?? 0;
  const approvedReports = stats?.approvedReportsCount ?? 0;

  return (
    <div className="grid grid-cols-2 gap-3.5 h-full">
      {/* 1. Active Employees */}
      <Card className="p-4 sm:p-5 rounded-xl flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Total Employees
          </span>
          <Users className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
        </div>

        <div className="space-y-1.5 mt-4">
          <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
            {totalEmployees}
          </div>
          <p className="text-[11px] font-medium text-primary dark:text-[#4ade80]">
            Active staff accounts
          </p>
        </div>
      </Card>

      {/* 2. Reports Awaiting Review */}
      <Card className="p-4 sm:p-5 rounded-xl flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Awaiting Review
          </span>
          <Clock className="h-4 w-4 text-[#1D60C9] dark:text-[#60a5fa] shrink-0" strokeWidth={1.75} />
        </div>

        <div className="space-y-1.5 mt-4">
          <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
            {awaitingReview}
          </div>
          <p className="text-[11px] font-medium text-[#1D60C9] dark:text-[#60a5fa]">
            Pending approval
          </p>
        </div>
      </Card>

      {/* 3. Corrections Pending */}
      <Card className="p-4 sm:p-5 rounded-xl flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Corrections Pending
          </span>
          <AlertTriangle className="h-4 w-4 text-[#DC5252] dark:text-[#f87171] shrink-0" strokeWidth={1.75} />
        </div>

        <div className="space-y-1.5 mt-4">
          <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
            {correctionsPending}
          </div>
          <p className="text-[11px] font-medium text-[#DC5252] dark:text-[#f87171]">
            {correctionsPending > 0 ? 'Action required' : 'All clear'}
          </p>
        </div>
      </Card>

      {/* 4. Approved Today */}
      <Card className="p-4 sm:p-5 rounded-xl flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Approved Reports
          </span>
          <CheckCircle2 className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
        </div>

        <div className="space-y-1.5 mt-4">
          <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
            {approvedReports}
          </div>
          <p className="text-[11px] font-medium text-primary dark:text-[#4ade80]">
            Verified today
          </p>
        </div>
      </Card>
    </div>
  );
}
