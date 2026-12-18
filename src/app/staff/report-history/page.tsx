'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  History,
  Eye,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Filter,
  ChevronLeft,
  ChevronRight,
  FileEdit,
  X,
  Paperclip,
  MapPin,
  FileText,
  AlertCircle,
  ArrowRight,
  Calendar,
  RotateCcw,
  Download,
} from 'lucide-react';
import { DailyReport, ReportAttachment } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { formatReadableDate, formatReadableDateTime } from '@/lib/utils/date-utils';
import { FieldActivityReviewList } from '@/components/reports/FieldActivityReviewList';

function formatSubmissionTime(isoStr?: string): string {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch {
    return '';
  }
}

export default function StaffReportHistoryPage() {
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // View Modal
  const [viewingReport, setViewingReport] = useState<DailyReport | null>(null);

  useEffect(() => {
    fetch('/api/reports')
      .then((res) => res.json())
      .then((data) => {
        if (data.reports) setReports(data.reports);
      })
      .finally(() => setLoading(false));
  }, []);

  // Summary counts computed from real reports data
  const pendingCount = reports.filter(
    (r) => r.status === 'submitted' || r.status === 'under_review' || r.status === 'resubmitted'
  ).length;
  const approvedCount = reports.filter((r) => r.status === 'approved').length;
  const actionCount = reports.filter(
    (r) => r.status === 'correction_requested' || r.status === 'edit_requested'
  ).length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 font-bold text-[10px] sm:text-xs">
            <CheckCircle2 className="h-3 w-3 mr-1" /> Approved
          </Badge>
        );
      case 'submitted':
      case 'under_review':
      case 'resubmitted':
        return (
          <Badge className="bg-amber-50 text-amber-900 border-amber-200 font-bold text-[10px] sm:text-xs">
            <Clock className="h-3 w-3 mr-1" /> {status === 'resubmitted' ? 'Resubmitted' : 'Awaiting Review'}
          </Badge>
        );
      case 'correction_requested':
      case 'edit_requested':
        return (
          <Badge className="bg-rose-50 text-rose-800 border-rose-200 font-bold text-[10px] sm:text-xs">
            <AlertTriangle className="h-3 w-3 mr-1" /> {status === 'edit_requested' ? 'Edit Requested' : 'Correction Required'}
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-red-50 text-red-800 border-red-200 font-bold text-[10px] sm:text-xs">
            <X className="h-3 w-3 mr-1" /> Rejected
          </Badge>
        );
      case 'draft':
      default:
        return (
          <Badge variant="outline" className="text-slate-600 font-bold text-[10px] sm:text-xs">
            Draft
          </Badge>
        );
    }
  };

  const filteredReports = reports.filter((r) => {
    let matchesStatus = true;
    if (statusFilter === 'awaiting') {
      matchesStatus = r.status === 'submitted' || r.status === 'under_review' || r.status === 'resubmitted';
    } else if (statusFilter === 'action') {
      matchesStatus = r.status === 'correction_requested' || r.status === 'edit_requested';
    } else if (statusFilter !== 'all') {
      matchesStatus = r.status === statusFilter;
    }

    const matchesStart = !startDate || r.reportDate >= startDate;
    const matchesEnd = !endDate || r.reportDate <= endDate;
    return matchesStatus && matchesStart && matchesEnd;
  });

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / itemsPerPage));
  const paginatedReports = filteredReports.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const hasActiveFilters = statusFilter !== 'all' || startDate !== '' || endDate !== '';

  const clearAllFilters = () => {
    setStatusFilter('all');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-5">
      {/* 1. Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 sm:h-6 sm:w-6 text-primary shrink-0" />
          <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
            My Activity Report History
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1 leading-relaxed">
          Review submitted activity logs, check approval status, and inspect field inspection evidence.
        </p>
      </div>

      {/* 2. Top Meta Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
        <div className="bg-card rounded-xl p-3 border border-border flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Total Reports</span>
            <span className="text-xl sm:text-2xl font-bold text-foreground leading-tight">{reports.length}</span>
          </div>
          <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
            <FileText className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-card rounded-xl p-3 border border-border flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider block">Pending</span>
            <span className="text-xl sm:text-2xl font-bold text-amber-800 dark:text-amber-200 leading-tight">{pendingCount}</span>
          </div>
          <div className="h-8 w-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-700 dark:text-amber-300">
            <Clock className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-card rounded-xl p-3 border border-border flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">Approved</span>
            <span className="text-xl sm:text-2xl font-bold text-emerald-800 dark:text-emerald-200 leading-tight">{approvedCount}</span>
          </div>
          <div className="h-8 w-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-card rounded-xl p-3 border border-border flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-destructive uppercase tracking-wider block">Action Needed</span>
            <span className="text-xl sm:text-2xl font-bold text-destructive leading-tight">{actionCount}</span>
          </div>
          <div className="h-8 w-8 rounded-lg bg-destructive/10 flex items-center justify-center text-destructive">
            <AlertCircle className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* 3. Filter Panel */}
      <Card>
        <CardContent className="p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs sm:text-sm font-bold text-foreground">Filter Reports</span>
              <span className="text-[11px] font-semibold bg-muted text-muted-foreground px-2 py-0.5 rounded-md tabular-nums">
                {filteredReports.length} of {reports.length}
              </span>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-primary hover:opacity-80 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Status Selector */}
            <div>
              <label htmlFor="status-filter" className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Status
              </label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All Statuses</option>
                <option value="approved">Approved</option>
                <option value="awaiting">Awaiting Review</option>
                <option value="action">Correction Required</option>
                <option value="rejected">Rejected</option>
                <option value="draft">Draft</option>
              </select>
            </div>

            {/* From Date */}
            <div>
              <label htmlFor="from-date" className="block text-[11px] font-semibold text-muted-foreground mb-1">
                From Date
              </label>
              <Input
                id="from-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 text-xs"
              />
            </div>

            {/* To Date */}
            <div>
              <label htmlFor="to-date" className="block text-[11px] font-semibold text-muted-foreground mb-1">
                To Date
              </label>
              <Input
                id="to-date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {/* Active Filter Badges */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border">
              {statusFilter !== 'all' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-muted text-foreground px-2.5 py-0.5 rounded-md">
                  Status: <span className="capitalize font-bold">{statusFilter.replace('_', ' ')}</span>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className="text-muted-foreground hover:text-foreground ml-0.5"
                    aria-label="Remove status filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {startDate && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-muted text-foreground px-2.5 py-0.5 rounded-md">
                  From: {formatReadableDate(startDate)}
                  <button
                    type="button"
                    onClick={() => setStartDate('')}
                    className="text-muted-foreground hover:text-foreground ml-0.5"
                    aria-label="Remove start date filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {endDate && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-muted text-foreground px-2.5 py-0.5 rounded-md">
                  To: {formatReadableDate(endDate)}
                  <button
                    type="button"
                    onClick={() => setEndDate('')}
                    className="text-muted-foreground hover:text-foreground ml-0.5"
                    aria-label="Remove end date filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Submission History */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-sm font-bold text-foreground uppercase tracking-wider">
            Reports History
          </h2>
          <span className="text-xs text-muted-foreground font-medium tabular-nums">
            Page {currentPage} of {totalPages}
          </span>
        </div>

        {loading ? (
          <div className="bg-card p-8 text-center rounded-xl border border-border space-y-2">
            <Clock className="h-6 w-6 text-primary animate-spin mx-auto" />
            <p className="text-xs text-muted-foreground font-medium">Loading report history...</p>
          </div>
        ) : paginatedReports.length === 0 ? (
          <div className="bg-card p-8 text-center rounded-xl border border-border space-y-2">
            <FileText className="h-8 w-8 text-muted-foreground/50 mx-auto" />
            <h3 className="text-sm font-bold text-foreground">No Reports Found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              No activity logs match your filter criteria. Try clearing or expanding your date range.
            </p>
            {hasActiveFilters && (
              <Button size="sm" variant="outline" onClick={clearAllFilters} className="mt-2 text-xs font-semibold">
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Desktop Table View (>= 768px) */}
            <div className="hidden md:block bg-card rounded-xl border border-border overflow-hidden">
              <Table className="tabular-nums">
                <TableHeader>
                  <TableRow>
                    <TableHead>Report Date</TableHead>
                    <TableHead>Work Location</TableHead>
                    <TableHead>Evidence</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted At</TableHead>
                    <TableHead>Supervisor Notes</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedReports.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-bold text-foreground whitespace-nowrap">
                        {formatReadableDate(r.reportDate)}
                        {r.isLate && <Badge variant="warning" className="ml-1 text-[10px]">Late</Badge>}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-muted-foreground max-w-[200px] truncate">
                        {r.workLocation || '—'}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-primary whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Paperclip className="h-3.5 w-3.5" /> {r.attachments?.length || 0} Files
                        </span>
                      </TableCell>
                      <TableCell>{getStatusBadge(r.status)}</TableCell>
                      <TableCell className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                        {formatReadableDateTime(r.submittedAt)}
                      </TableCell>
                      <TableCell className="text-xs italic text-muted-foreground max-w-xs truncate">
                        {r.reviewComments || r.editRequest?.reason || '—'}
                      </TableCell>
                      <TableCell className="text-right space-x-1.5 whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewingReport(r)}
                          className="text-xs font-semibold h-8 rounded-lg"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" /> View Report
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => window.open(`/api/field-reports/${r.id}/pdf`, '_blank')}
                          className="text-xs font-semibold h-8 rounded-lg text-primary hover:bg-accent"
                          title="Download Daily PDF"
                        >
                          PDF
                        </Button>

                        {(r.status === 'correction_requested' || r.status === 'edit_requested' || r.status === 'draft') && (
                          <Link href={`/staff/daily-report?id=${r.id}`}>
                            <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold h-8 rounded-lg">
                              <FileEdit className="h-3.5 w-3.5 mr-1" /> Edit &amp; Resubmit
                            </Button>
                          </Link>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards List (< 768px) */}
            <div className="md:hidden space-y-3 tabular-nums">
              {paginatedReports.map((r) => {
                const subTime = formatSubmissionTime(r.submittedAt);
                const hasEvidence = r.attachments && r.attachments.length > 0;
                const activityHeadline = r.activities ? r.activities.split('\n')[0].substring(0, 90) : 'Daily Field Inspection Log';
                const isActionNeeded = r.status === 'correction_requested' || r.status === 'edit_requested' || r.status === 'draft';

                return (
                  <article
                    key={r.id}
                    className="bg-card rounded-xl border border-border p-4 flex flex-col gap-3"
                  >
                    {/* Top Row: Date, Submission Time & Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-foreground">
                            {formatReadableDate(r.reportDate)}
                          </span>
                          {r.isLate && (
                            <Badge variant="warning" className="text-[9px] uppercase font-bold py-0 px-1.5">
                              Late
                            </Badge>
                          )}
                        </div>
                        {subTime && (
                          <p className="text-xs text-muted-foreground font-medium">Submitted at {subTime}</p>
                        )}
                      </div>
                      <div className="shrink-0">{getStatusBadge(r.status)}</div>
                    </div>

                    {/* Activity Headline & Work Location */}
                    <div className="space-y-1.5">
                      <h3 className="font-semibold text-xs sm:text-sm text-foreground leading-snug">
                        {activityHeadline}
                      </h3>
                      <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0 mt-0.5" />
                        <span className="leading-snug break-words">
                          {r.workLocation || 'Location not specified'}
                        </span>
                      </div>
                    </div>

                    {/* Evidence / Attachments Indicator */}
                    <div>
                      {hasEvidence ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-muted text-foreground px-2.5 py-1 rounded-lg">
                          <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{r.attachments!.length} {r.attachments!.length === 1 ? 'Evidence File' : 'Evidence Files'} Attached</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground italic">
                          <Paperclip className="h-3.5 w-3.5" />
                          <span>No attachments provided</span>
                        </span>
                      )}
                    </div>

                    {/* Supervisor / Reviewer Feedback Callout */}
                    {r.status === 'approved' && (r.reviewComments || r.reviewerName) && (
                      <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-lg p-3 flex items-start gap-2.5 text-xs">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <div className="leading-snug">
                          <span className="font-bold text-emerald-900 dark:text-emerald-200 block mb-0.5">
                            Reviewed by {r.reviewerName || 'Supervisor'}
                          </span>
                          <p className="text-muted-foreground italic">
                            &ldquo;{r.reviewComments || 'Approved without additional notes.'}&rdquo;
                          </p>
                        </div>
                      </div>
                    )}

                    {(r.status === 'correction_requested' || r.status === 'edit_requested') &&
                      (r.editRequest?.reason || r.reviewComments) && (
                        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-start gap-2.5 text-xs">
                          <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                          <div className="space-y-1 leading-snug">
                            <span className="font-bold text-destructive block">Revision Instructions:</span>
                            <p className="text-foreground italic">
                              &ldquo;{r.editRequest?.reason || r.reviewComments}&rdquo;
                            </p>
                            {r.editRequest?.instructions && (
                              <p className="text-muted-foreground font-medium pt-0.5 border-t border-destructive/15">
                                Details: {r.editRequest.instructions}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                    {r.status === 'rejected' && r.reviewComments && (
                      <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-start gap-2.5 text-xs">
                        <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                        <div className="leading-snug">
                          <span className="font-bold text-destructive block mb-0.5">Rejected by Supervisor:</span>
                          <p className="text-muted-foreground italic">&ldquo;{r.reviewComments}&rdquo;</p>
                        </div>
                      </div>
                    )}

                    {/* Card Actions */}
                    <div className="pt-1 flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setViewingReport(r)}
                        className="text-xs font-semibold text-foreground hover:text-primary hover:bg-accent px-2"
                      >
                        <span>View Details</span>
                        <ArrowRight className="h-3.5 w-3.5 ml-1" />
                      </Button>

                      {isActionNeeded && (
                        <Link href={`/staff/daily-report?id=${r.id}`}>
                          <Button
                            size="sm"
                            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs h-9 rounded-lg"
                          >
                            <FileEdit className="h-3.5 w-3.5 mr-1" />
                            <span>Update &amp; Resubmit</span>
                          </Button>
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="bg-card rounded-xl border border-border p-3 flex items-center justify-between text-xs mt-4 tabular-nums">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-9 font-semibold"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>

                <span className="text-muted-foreground font-semibold">
                  Page <strong className="text-foreground">{currentPage}</strong> of{' '}
                  <strong className="text-foreground">{totalPages}</strong>
                </span>

                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="h-9 font-semibold"
                >
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. View Report Detail Dialog */}
      {viewingReport && (
        <Dialog
          open={Boolean(viewingReport)}
          onOpenChange={() => setViewingReport(null)}
          title={`Daily Report - ${formatReadableDate(viewingReport.reportDate)}`}
          description={`Work location: ${viewingReport.workLocation || 'Field'} | Status: ${viewingReport.status.toUpperCase()}${viewingReport.revisionNumber > 1 ? ` (Revision #${viewingReport.revisionNumber})` : ''}`}
          maxWidth="max-w-4xl"
        >
          <div className="space-y-4 max-h-[75vh] overflow-y-auto text-xs pr-1">
            {/* Status & Reviewer feedback */}
            {(viewingReport.editRequest?.reason || viewingReport.reviewComments) && (
              <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/60 space-y-1">
                <span className="font-bold text-amber-900 dark:text-amber-300 block mb-0.5">
                  {viewingReport.status === 'edit_requested' ? 'Revision Instructions from Supervisor:' : 'Reviewer Feedback:'}
                </span>
                <p className="text-foreground italic">&ldquo;{viewingReport.editRequest?.reason || viewingReport.reviewComments}&rdquo;</p>
                {viewingReport.editRequest?.instructions && (
                  <p className="text-amber-950 dark:text-amber-200 font-medium pt-1 border-t border-amber-200/60">
                    <span className="font-bold">Instructions:</span> {viewingReport.editRequest.instructions}
                  </p>
                )}
              </div>
            )}

            {(viewingReport as any).fieldReport &&
            Array.isArray((viewingReport as any).fieldReport.activities) &&
            (viewingReport as any).fieldReport.activities.length > 0 ? (
              <FieldActivityReviewList fieldReport={(viewingReport as any).fieldReport} />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl">
                  <div>
                    <span className="text-slate-500 font-medium block">Working Hours:</span>
                    <span className="font-bold text-slate-800">{viewingReport.workStartTime || '09:00'} - {viewingReport.workEndTime || '18:00'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium block">Farmers / Meetings:</span>
                    <span className="font-bold text-emerald-800">{viewingReport.farmersVisited || 0} farmers | {viewingReport.meetingsConducted || 0} meetings</span>
                  </div>
                </div>

                <div>
                  <span className="font-bold text-slate-800 block mb-1">Activities Performed:</span>
                  <p className="p-3 bg-slate-50 rounded-xl text-slate-700 whitespace-pre-wrap">{viewingReport.activities}</p>
                </div>

                <div>
                  <span className="font-bold text-slate-800 block mb-1">Completed Tasks:</span>
                  <p className="p-3 bg-slate-50 rounded-xl text-slate-700 whitespace-pre-wrap">{viewingReport.completedTasks}</p>
                </div>

                {viewingReport.achievements && (
                  <div>
                    <span className="font-bold text-slate-800 block mb-1">Achievements & Results:</span>
                    <p className="p-3 bg-slate-50 rounded-xl text-slate-700">{viewingReport.achievements}</p>
                  </div>
                )}

                {viewingReport.challenges && (
                  <div>
                    <span className="font-bold text-amber-900 block mb-1">Challenges Faced:</span>
                    <p className="p-3 bg-amber-50 rounded-xl text-slate-700">{viewingReport.challenges}</p>
                  </div>
                )}

                {viewingReport.nextDayPlan && (
                  <div>
                    <span className="font-bold text-slate-800 block mb-1">Next Day Plan:</span>
                    <p className="p-3 bg-slate-50 rounded-xl text-slate-700">{viewingReport.nextDayPlan}</p>
                  </div>
                )}

                {/* Attachments */}
                {viewingReport.attachments && viewingReport.attachments.length > 0 && (
                  <div>
                    <span className="font-bold text-slate-800 block mb-1">
                      Uploaded Evidence Attachments ({viewingReport.attachments.length}):
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {viewingReport.attachments.map((att: ReportAttachment) => (
                        <div key={att.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                          <span className="font-bold text-slate-800 block truncate">{att.originalFilename}</span>
                          {att.caption && <span className="text-[10px] text-emerald-700 italic block">{att.caption}</span>}
                          {att.downloadUrl && (
                            <a href={att.downloadUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-600 underline font-bold mt-1 inline-block">
                              View Attachment
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <Button
                type="button"
                size="sm"
                onClick={() => window.open(`/api/field-reports/${viewingReport.id}/pdf`, '_blank')}
                className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs h-9 rounded-xl"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" /> Download Full Daily PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setViewingReport(null)}
                className="text-xs font-bold h-9 rounded-xl"
              >
                Close
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

