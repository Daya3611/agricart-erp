'use client';

import React, { useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, User, Building2, MapPin, Calendar, Clock, MessageSquare } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LeaveRecord, UserProfile } from '@/types';

interface LeaveReviewModalProps {
  leave: LeaveRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUser: UserProfile;
  onRefresh?: () => void;
}

export function LeaveReviewModal({
  leave,
  open,
  onOpenChange,
  currentUser,
  onRefresh,
}: LeaveReviewModalProps) {
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!leave) return null;

  // Non-negotiable policy: Prevent self-approval
  const isSelfApproval = currentUser.uid === leave.staffUid;

  const handleReviewAction = async (action: 'approved' | 'rejected') => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (action === 'rejected' && (!rejectionReason.trim() || rejectionReason.trim().length < 3)) {
      setErrorMsg('Please specify a rejection reason explaining why the leave is denied (min 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/leaves/${leave.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          rejectionReason: action === 'rejected' ? rejectionReason.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update leave status.');
      }

      setSuccessMsg(`Leave request successfully ${action.toUpperCase()}!`);
      setTimeout(() => {
        onOpenChange(false);
        setRejectionReason('');
        setSuccessMsg(null);
        if (onRefresh) onRefresh();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const statusVariant =
    leave.approvalStatus === 'approved'
      ? 'default'
      : leave.approvalStatus === 'rejected'
      ? 'destructive'
      : 'warning';

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Review Leave Application"
      description={`Leave request submitted for ${leave.staffName} (${leave.employeeId})`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4 pt-1 text-xs">
        {/* Status Header Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-muted/40 rounded-xl border border-border">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">Current Status:</span>
            <Badge variant={statusVariant} className="uppercase text-[11px] font-bold">
              {leave.approvalStatus}
            </Badge>
            <Badge variant="secondary" className="capitalize text-[11px] font-semibold">
              {leave.leaveType.replace('_', ' ')}
            </Badge>
          </div>

          <div className="text-muted-foreground font-medium">
            Requested on {new Date(leave.createdAt).toLocaleDateString('en-IN')}
          </div>
        </div>

        {/* Self-approval Warning */}
        {isSelfApproval && (
          <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-xl text-amber-900 dark:text-amber-200 font-semibold flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Self-Approval Prohibited</p>
              <p className="text-[11px] mt-0.5 opacity-90">
                Company policy prevents users from approving or rejecting their own leave requests. Another administrator or supervisor must review this application.
              </p>
            </div>
          </div>
        )}

        {/* Employee Summary Card */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-primary/5 rounded-xl border border-primary/15">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-primary shrink-0" />
            <div>
              <span className="text-[10px] text-muted-foreground font-semibold block">Employee</span>
              <span className="font-bold text-foreground">{leave.staffName}</span>
              <span className="text-[10px] text-muted-foreground block">{leave.employeeId}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary shrink-0" />
            <div>
              <span className="text-[10px] text-muted-foreground font-semibold block">Department</span>
              <span className="font-bold text-foreground">{leave.departmentName || 'Field Operations'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary shrink-0" />
            <div>
              <span className="text-[10px] text-muted-foreground font-semibold block">Center</span>
              <span className="font-bold text-foreground">{leave.centerName || 'Main Center'}</span>
            </div>
          </div>
        </div>

        {/* Dates & Duration Details */}
        <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
          <div className="p-3 bg-card rounded-xl border border-border">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Start Date</span>
            <span className="text-sm font-bold text-foreground mt-0.5 block">{leave.startDate}</span>
          </div>

          <div className="p-3 bg-card rounded-xl border border-border">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">End Date</span>
            <span className="text-sm font-bold text-foreground mt-0.5 block">{leave.endDate}</span>
          </div>

          <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/60">
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">Duration</span>
            <span className="text-base font-bold text-emerald-900 dark:text-emerald-200 mt-0.5 block">
              {leave.daysCount} {leave.daysCount === 1 ? 'Day' : 'Days'}
              {leave.isHalfDay && ' (Half)'}
            </span>
          </div>
        </div>

        {/* Reason Box */}
        <div className="p-3.5 bg-card rounded-xl border border-border space-y-1">
          <span className="font-bold text-foreground block">Reason for Leave:</span>
          <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{leave.reason}</p>
        </div>

        {/* Supporting Attachment */}
        {leave.attachmentUrl && (
          <div className="p-3 bg-muted/40 rounded-xl border border-border flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground">Supporting Attachment Provided:</span>
            <a
              href={leave.attachmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline font-bold hover:opacity-80 shrink-0"
            >
              View Document
            </a>
          </div>
        )}

        {/* Existing Decision / Rejection details if already reviewed */}
        {leave.rejectionReason && (
          <div className="p-3.5 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive space-y-1">
            <span className="font-bold block">Previous Rejection Reason:</span>
            <p className="italic">{leave.rejectionReason}</p>
            <p className="text-[10px] opacity-80 mt-1">
              Rejected by {leave.rejectedByName || 'Supervisor'} on {leave.rejectedAt ? new Date(leave.rejectedAt).toLocaleString('en-IN') : 'Recent'}
            </p>
          </div>
        )}

        {/* Feedback alerts */}
        {errorMsg && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-lg text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Review Action Form (Visible when pending and not self-approval) */}
        {leave.approvalStatus === 'pending' && !isSelfApproval && (
          <div className="pt-3 border-t border-border space-y-3">
            <div>
              <label className="font-semibold text-foreground block mb-1 flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-primary" /> Rejection Remarks (Required if rejecting):
              </label>
              <textarea
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain the reason if you need to reject this leave request..."
                className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <Button
                variant="outline"
                onClick={() => handleReviewAction('rejected')}
                disabled={submitting}
                className="border-destructive/40 text-destructive hover:bg-destructive/10 font-semibold"
              >
                <XCircle className="h-4 w-4 mr-1" /> Reject Leave
              </Button>
              <Button
                onClick={() => handleReviewAction('approved')}
                disabled={submitting}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                <CheckCircle2 className="h-4 w-4 mr-1" /> Approve Leave
              </Button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
