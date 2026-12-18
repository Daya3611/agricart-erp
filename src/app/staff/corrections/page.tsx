'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, FileEdit, CheckCircle2, Clock, AlertCircle, Paperclip } from 'lucide-react';
import { DailyReport } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatReadableDate, formatReadableDateTime } from '@/lib/utils/date-utils';

export default function StaffCorrectionsPage() {
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/reports')
      .then((res) => res.json())
      .then((data) => {
        if (data.reports) {
          // Filter reports with correction_requested or edit_requested status
          setReports(data.reports.filter((r: DailyReport) => r.status === 'correction_requested' || r.status === 'edit_requested'));
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2 tracking-tight">
          <AlertCircle className="h-5 w-5 text-destructive shrink-0" /> Corrections & Edits Required
        </h1>
        <p className="text-xs text-muted-foreground font-medium mt-0.5">
          Daily reports that require your review and resubmission based on manager feedback.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold text-foreground tabular-nums">
            Pending Corrections Queue ({reports.length})
          </CardTitle>
          <CardDescription>
            Click &ldquo;Edit &amp; Resubmit&rdquo; to modify the report according to reviewer instructions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="p-8 text-center text-xs text-muted-foreground">Checking for required corrections...</div>
          ) : reports.length === 0 ? (
            <div className="p-8 text-center bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/60 space-y-2">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h3 className="font-bold text-emerald-950 dark:text-emerald-200 text-sm">No Corrections Required</h3>
              <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium max-w-md mx-auto">
                All of your submitted daily activity reports have either been approved or are currently undergoing initial review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="p-4 sm:p-5 bg-destructive/5 rounded-xl border border-destructive/20 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-destructive/15 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-foreground text-sm">
                        Report for {formatReadableDate(r.reportDate)}
                      </span>
                      <Badge variant="destructive" className="text-[10px] uppercase font-bold">
                        {r.status === 'edit_requested' ? 'Edit Requested' : 'Correction Requested'}
                      </Badge>
                      {r.isLate && <Badge variant="warning" className="text-[10px]">Late Submission</Badge>}
                    </div>

                    <span className="text-[11px] text-muted-foreground font-medium">
                      Reviewed: {r.reviewedAt ? formatReadableDateTime(r.reviewedAt) : 'Recently'}
                    </span>
                  </div>

                  {/* Reviewer Feedback Box */}
                  <div className="p-3.5 bg-card rounded-xl border border-border text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-destructive">
                        Reviewer: {r.editRequest?.requesterName || r.reviewerName || 'Department Manager'}
                      </span>
                      {r.editRequest?.requestedAt && (
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {formatReadableDateTime(r.editRequest.requestedAt)}
                        </span>
                      )}
                    </div>
                    <p className="text-foreground italic">
                      &ldquo;{r.editRequest?.reason || r.reviewComments || 'Please provide additional details regarding your activities and tasks.'}&rdquo;
                    </p>
                    {r.editRequest?.instructions && (
                      <div className="p-2.5 bg-amber-50/80 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-900/60 text-[11px] text-amber-950 dark:text-amber-200 font-medium">
                        <span className="font-bold block text-amber-900 dark:text-amber-300 mb-0.5">Specific Instructions:</span>
                        {r.editRequest.instructions}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-muted-foreground">
                    <div>
                      <span className="font-semibold text-foreground block">Reported Activities:</span>
                      <p className="whitespace-pre-wrap break-words">{r.activities}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-foreground block">Completed Tasks:</span>
                      <p className="whitespace-pre-wrap break-words">{r.completedTasks}</p>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-destructive/15">
                    <span className="text-xs font-semibold text-primary inline-flex items-center gap-1 tabular-nums">
                      <Paperclip className="h-3.5 w-3.5" /> {r.attachments?.length || 0} attachments uploaded
                    </span>

                    <Link href={`/staff/daily-report?id=${r.id}`} className="w-full sm:w-auto">
                      <Button variant="destructive" className="w-full sm:w-auto rounded-lg font-semibold text-xs h-9">
                        <FileEdit className="h-3.5 w-3.5 mr-1.5" /> Edit & Resubmit Report
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
