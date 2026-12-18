'use client';

import React from 'react';
import { History, User, Building2, MapPin, Calendar, Clock, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { LeaveRecord } from '@/types';

interface LeaveDetailsModalProps {
  leave: LeaveRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LeaveDetailsModal({ leave, open, onOpenChange }: LeaveDetailsModalProps) {
  if (!leave) return null;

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
      title="Leave Record Details"
      description={`Leave Ref #${leave.id.slice(-8)} — ${leave.staffName}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4 pt-1 text-xs">
        {/* Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-muted/40 rounded-xl border border-border">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">Status:</span>
            <Badge variant={statusVariant} className="uppercase font-bold text-[11px]">
              {leave.approvalStatus}
            </Badge>
            <Badge variant="secondary" className="capitalize font-semibold text-[11px]">
              {leave.leaveType.replace('_', ' ')}
            </Badge>
          </div>

          <div className="text-muted-foreground font-medium">
            Recorded: {new Date(leave.createdAt).toLocaleString('en-IN')}
          </div>
        </div>

        {/* Employee Summary */}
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

        {/* Duration Cards */}
        <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
          <div className="p-3 bg-card rounded-xl border border-border">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">From</span>
            <span className="text-xs font-bold text-foreground mt-0.5 block">{leave.startDate}</span>
          </div>

          <div className="p-3 bg-card rounded-xl border border-border">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">To</span>
            <span className="text-xs font-bold text-foreground mt-0.5 block">{leave.endDate}</span>
          </div>

          <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/60">
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">Days</span>
            <span className="text-sm font-bold text-emerald-900 dark:text-emerald-200 mt-0.5 block">
              {leave.daysCount} {leave.daysCount === 1 ? 'Day' : 'Days'}
              {leave.isHalfDay && ' (Half)'}
            </span>
          </div>
        </div>

        {/* Reason */}
        <div className="p-3.5 bg-card rounded-xl border border-border space-y-1">
          <span className="font-bold text-foreground block">Reason / Purpose:</span>
          <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{leave.reason}</p>
        </div>

        {/* Rejection Note if rejected */}
        {leave.rejectionReason && (
          <div className="p-3.5 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive space-y-1">
            <span className="font-bold block">Rejection Note:</span>
            <p className="italic">{leave.rejectionReason}</p>
            <p className="text-[10px] opacity-80 mt-1">
              Rejected by {leave.rejectedByName || 'Supervisor'} on {leave.rejectedAt ? new Date(leave.rejectedAt).toLocaleString('en-IN') : 'Recent'}
            </p>
          </div>
        )}

        {/* Audit Trail History */}
        <div className="space-y-2 pt-2">
          <h4 className="font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5 text-primary">
            <History className="h-4 w-4" /> Status Change Audit Trail
          </h4>

          {leave.auditHistory && leave.auditHistory.length > 0 ? (
            <div className="space-y-2">
              {leave.auditHistory.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-muted/40 rounded-xl border border-border flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground capitalize">{item.status}</span>
                      <span className="text-[10px] text-muted-foreground">by {item.actorName} ({item.actorRole})</span>
                    </div>
                    {item.note && <p className="text-muted-foreground text-[11px]">{item.note}</p>}
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono whitespace-nowrap">
                    {new Date(item.timestamp).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 bg-muted/40 rounded-xl text-muted-foreground text-center border border-border">
              No previous audit history recorded.
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
