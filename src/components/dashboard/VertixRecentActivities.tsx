'use client';

import React, { useState } from 'react';
import {
  Search,
  ChevronDown,
  Sprout,
  Users,
  FileText,
  Eye,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DailyReport } from '@/types';
import { formatReadableDate } from '@/lib/utils/date-utils';

interface VertixRecentActivitiesProps {
  reports: DailyReport[];
  loading?: boolean;
  onSelectReport?: (report: DailyReport) => void;
}

export function VertixRecentActivities({
  reports = [],
  loading = false,
  onSelectReport,
}: VertixRecentActivitiesProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'approved' | 'submitted' | 'under_review' | 'correction_requested' | 'draft'
  >('all');

  const filteredReports = reports.filter((r) => {
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'submitted' &&
        (r.status === 'submitted' || r.status === 'under_review' || r.status === 'resubmitted')) ||
      (statusFilter === 'correction_requested' &&
        (r.status === 'correction_requested' || r.status === 'edit_requested')) ||
      r.status === statusFilter;

    if (!matchesStatus) return false;
    if (!searchQuery.trim()) return true;

    const q = searchQuery.toLowerCase();
    return (
      (r.staffName && r.staffName.toLowerCase().includes(q)) ||
      (r.employeeId && r.employeeId.toLowerCase().includes(q)) ||
      (r.activities && r.activities.toLowerCase().includes(q)) ||
      (r.departmentName && r.departmentName.toLowerCase().includes(q)) ||
      (r.id && r.id.toLowerCase().includes(q))
    );
  });

  const formatReportId = (r: DailyReport) => {
    if (r.id && r.id.length > 6) {
      return `REP_${r.id.substring(r.id.length - 6).toUpperCase()}`;
    }
    return `REP_${(r.employeeId || '0000').replace(/\D/g, '').padStart(4, '0')}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#228B4E] dark:text-[#4ade80]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#228B4E] dark:bg-[#4ade80]" />
            Approved
          </span>
        );
      case 'submitted':
      case 'under_review':
      case 'resubmitted':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D60C9] dark:text-[#60a5fa]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1D60C9] dark:bg-[#60a5fa]" />
            In Review
          </span>
        );
      case 'correction_requested':
      case 'edit_requested':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D99A28] dark:text-[#fbbf24]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D99A28] dark:bg-[#fbbf24]" />
            Correction
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
            Draft
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC5252] dark:text-[#f87171]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#DC5252] dark:bg-[#f87171]" />
            Pending
          </span>
        );
    }
  };

  const getActivityIcon = (index: number) => {
    if (index % 3 === 0) return Sprout;
    if (index % 3 === 1) return Users;
    return FileText;
  };

  const visibleReports = filteredReports.slice(0, 8);

  return (
    <Card className="p-4 sm:p-6 rounded-xl">
      {/* Table Header: Title + Search + Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
        <h3 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
          Recent Activities
        </h3>

        <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search activities"
              aria-label="Search recent activities"
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-card border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring transition-colors"
            />
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              aria-label="Filter recent activities by status"
              className="w-full xs:w-auto appearance-none h-9 pl-3 pr-8 rounded-lg bg-card border border-border text-xs font-medium text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring cursor-pointer hover:bg-muted transition-colors"
            >
              <option value="all">All statuses</option>
              <option value="approved">Approved</option>
              <option value="submitted">In Review</option>
              <option value="correction_requested">Correction</option>
              <option value="draft">Draft</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-10 text-center text-xs text-muted-foreground">
          Loading recent activity records...
        </div>
      ) : visibleReports.length === 0 ? (
        <div className="py-10 text-center text-xs text-muted-foreground">
          No reporting activities found matching your criteria.
        </div>
      ) : (
        <>
          {/* Mobile Compact Cards (< md) */}
          <div className="md:hidden space-y-2.5">
            {visibleReports.map((report, idx) => {
              const ActivityIcon = getActivityIcon(idx);
              return (
                <div
                  key={report.id || idx}
                  onClick={() => onSelectReport?.(report)}
                  className="p-3 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                        <ActivityIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {report.staffName || 'Field Officer'}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-mono tabular-nums truncate">
                          {formatReportId(report)} • {report.reportDate ? formatReadableDate(report.reportDate) : 'Today'}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0">{getStatusBadge(report.status)}</div>
                  </div>

                  <p className="text-xs text-foreground line-clamp-2">
                    {report.activities || 'Field inspection & consultation'}
                  </p>

                  <div className="flex items-center justify-between pt-1 border-t border-border/60 text-[11px] text-muted-foreground tabular-nums">
                    <span>
                      {report.farmersVisited || 0} Farmers • {report.meetingsConducted || 0} Meetings
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      <Eye className="h-3 w-3" /> View
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Data Table (>= md) */}
          <div className="hidden md:block overflow-x-auto -mx-6 px-6">
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-border text-muted-foreground font-semibold text-[11px]">
                  <th className="py-2.5 px-3">Report ID</th>
                  <th className="py-2.5 px-3">Activities &amp; Details</th>
                  <th className="py-2.5 px-3">Field Coverage</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleReports.map((report, idx) => {
                  const ActivityIcon = getActivityIcon(idx);

                  return (
                    <tr
                      key={report.id || idx}
                      className="hover:bg-muted/40 transition-colors cursor-pointer group"
                      onClick={() => onSelectReport?.(report)}
                    >
                      <td className="py-3 px-3 font-mono font-semibold text-foreground whitespace-nowrap">
                        {formatReportId(report)}
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                            <ActivityIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate max-w-[200px] lg:max-w-xs">
                              {report.activities || 'Field inspection & consultation'}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {report.staffName} • {report.departmentName || report.workLocation || 'Field Ops'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-semibold text-foreground">
                          {report.farmersVisited || 0} Farmers
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {report.meetingsConducted || 0} Meetings
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {getStatusBadge(report.status)}
                      </td>

                      <td className="py-3 px-3 text-muted-foreground font-medium whitespace-nowrap">
                        {report.reportDate ? formatReadableDate(report.reportDate) : 'Today'}
                      </td>

                      <td
                        className="py-3 px-2 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onSelectReport?.(report)}
                          className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                          aria-label={`View report ${formatReportId(report)}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
