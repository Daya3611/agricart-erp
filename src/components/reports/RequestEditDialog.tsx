'use client';

import React, { useState } from 'react';
import { AlertTriangle, Send, Calendar, User, Building2, MapPin, X } from 'lucide-react';
import { DailyReport } from '@/types';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatReadableDate } from '@/lib/utils/date-utils';

interface RequestEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: DailyReport;
  onSuccess: () => void;
}

export function RequestEditDialog({
  open,
  onOpenChange,
  report,
  onSuccess,
}: RequestEditDialogProps) {
  const [reason, setReason] = useState('');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setReason('');
      setInstructions('');
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!reason.trim()) {
      setError('Please provide a valid reason for requesting an edit.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/reports/${report.id}/request-edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: reason.trim(),
          instructions: instructions.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to submit edit request.');
      }

      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Request Report Edit"
      description="Reopen this approved report and send revision instructions to the staff member."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Report & Staff Summary Card */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 pb-2.5">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="font-bold text-foreground text-xs">
                Report Date: {formatReadableDate(report.reportDate)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground font-semibold">Status:</span>
              <Badge variant="default" className="text-[10px] font-bold">
                Approved
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-primary shrink-0" />
              <div>
                <p className="text-[10px] text-muted-foreground font-medium">Employee</p>
                <p className="font-bold text-foreground truncate">{report.staffName} ({report.employeeId})</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <div>
                <p className="text-[10px] text-muted-foreground font-medium">Department</p>
                <p className="font-bold text-foreground truncate">{report.departmentName}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Workflow Notice */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Submitting this request will change the status to <strong>Edit Requested</strong>. The employee will be notified to revise and resubmit. The original approval record is preserved in the audit history.
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs font-semibold text-destructive">
            {error}
          </div>
        )}

        {/* Form Inputs */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Reason for Requesting Edit <span className="text-destructive">*</span></span>
              <span className="text-[10px] text-muted-foreground font-normal">Required</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Clearly explain why this approved report needs revision..."
              className="w-full rounded-lg border border-input bg-background p-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Specific Instructions for Employee</span>
              <span className="text-[10px] text-muted-foreground font-normal">Optional</span>
            </label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Update visited farmer counts, correct start time, or re-upload missing field photos..."
              className="w-full rounded-lg border border-input bg-background p-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {/* Dialog Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
            className="rounded-lg px-4 text-xs font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={submitting || !reason.trim()}
            className="rounded-lg px-4 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            {submitting ? (
              'Submitting...'
            ) : (
              <>
                <Send className="h-3.5 w-3.5 mr-1.5" /> Send Edit Request
              </>
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
