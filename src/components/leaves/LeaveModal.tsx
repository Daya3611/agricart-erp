'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, User, Building2, MapPin, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { LeaveType, UserProfile } from '@/types';
import { calculateLeaveDays } from '@/lib/utils/leave';
import { MediaUpload } from '@/components/media/media-upload';

interface LeaveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUser: UserProfile;
  employees: UserProfile[];
  preselectedStaffUid?: string;
  onSuccess?: () => void;
}

export function LeaveModal({
  open,
  onOpenChange,
  currentUser,
  employees,
  preselectedStaffUid,
  onSuccess,
}: LeaveModalProps) {
  const isStaffOnly = currentUser.role === 'staff';

  const [selectedStaffUid, setSelectedStaffUid] = useState<string>(
    preselectedStaffUid || (isStaffOnly ? currentUser.uid : '')
  );
  const [leaveType, setLeaveType] = useState<LeaveType>('casual');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [isHalfDay, setIsHalfDay] = useState<boolean>(false);
  const [halfDayType, setHalfDayType] = useState<'first_half' | 'second_half'>('first_half');
  const [reason, setReason] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Auto-select staff user if provided
  useEffect(() => {
    if (preselectedStaffUid) {
      setSelectedStaffUid(preselectedStaffUid);
    } else if (isStaffOnly) {
      setSelectedStaffUid(currentUser.uid);
    } else if (!selectedStaffUid && employees.length > 0) {
      setSelectedStaffUid(employees[0].uid);
    }
  }, [preselectedStaffUid, isStaffOnly, currentUser.uid, employees]);

  // Selected employee metadata
  const selectedEmp = employees.find((e) => e.uid === selectedStaffUid) || (isStaffOnly ? currentUser : null);

  // Auto-set end date equal to start date if half day
  useEffect(() => {
    if (isHalfDay && startDate) {
      setEndDate(startDate);
    }
  }, [isHalfDay, startDate]);

  const daysCount = calculateLeaveDays(startDate, endDate, isHalfDay);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!selectedStaffUid) {
      setErrorMsg('Please select an employee.');
      return;
    }
    if (!startDate || !endDate) {
      setErrorMsg('Please select both start date and end date.');
      return;
    }
    if (endDate < startDate) {
      setErrorMsg('End date cannot be earlier than start date.');
      return;
    }
    if (!reason.trim() || reason.trim().length < 3) {
      setErrorMsg('Please provide a reason for the leave request (min 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staffUid: selectedStaffUid,
          leaveType,
          startDate,
          endDate,
          isHalfDay,
          halfDayType: isHalfDay ? halfDayType : undefined,
          reason,
          attachmentUrl: attachmentUrl.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to submit leave request.');
      }

      setSuccessMsg('✅ Leave record successfully created and placed in pending queue!');
      setTimeout(() => {
        onOpenChange(false);
        setReason('');
        setStartDate('');
        setEndDate('');
        setIsHalfDay(false);
        setSuccessMsg(null);
        if (onSuccess) onSuccess();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Create / Request Leave Record"
      description="Record an official employee absence for approval and monthly report tracking"
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1 text-xs">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-bold flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 font-bold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 1. Employee Selection */}
        <div>
          <label className="font-semibold text-foreground block mb-1">Select Employee *</label>
          {isStaffOnly ? (
            <div className="p-3 bg-muted/40 border border-border rounded-lg flex items-center gap-2 font-semibold text-foreground">
              <User className="h-4 w-4 text-primary" />
              <span>
                {currentUser.fullName} ({currentUser.employeeId})
              </span>
            </div>
          ) : (
            <Select
              value={selectedStaffUid}
              onChange={(e) => setSelectedStaffUid(e.target.value)}
              required
            >
              <option value="">-- Choose Employee --</option>
              {employees.map((emp) => (
                <option key={emp.uid} value={emp.uid}>
                  {emp.fullName} ({emp.employeeId}) - {emp.departmentName || 'Field Ops'}
                </option>
              ))}
            </Select>
          )}
        </div>

        {/* Department and Center Auto-populated display */}
        {selectedEmp && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-primary/5 rounded-xl border border-primary/15">
            <div className="flex items-center gap-2">
              <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <div>
                <span className="text-[10px] text-muted-foreground font-semibold block">Department</span>
                <span className="text-xs font-bold text-foreground">{selectedEmp.departmentName || 'Field Operations'}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
              <div>
                <span className="text-[10px] text-muted-foreground font-semibold block">Assigned Center</span>
                <span className="text-xs font-bold text-foreground">
                  {selectedEmp.assignedCenterNames?.[0] || 'Nashik Center'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 2. Leave Type */}
        <div>
          <label className="font-semibold text-foreground block mb-1">Leave Type *</label>
          <Select
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value as LeaveType)}
            required
          >
            <option value="casual">Casual Leave (CL)</option>
            <option value="sick">Sick / Medical Leave (SL)</option>
            <option value="earned">Earned / Paid Leave (EL)</option>
            <option value="unpaid">Loss of Pay / Unpaid (LWP)</option>
            <option value="half_day">Half-Day Leave</option>
            <option value="compensatory">Compensatory Off (Comp-Off)</option>
            <option value="maternity">Maternity Leave</option>
            <option value="paternity">Paternity Leave</option>
            <option value="other">Other Official Absence</option>
          </Select>
        </div>

        {/* Half day toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-muted/40 border border-border rounded-lg">
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-foreground">
            <input
              type="checkbox"
              checked={isHalfDay}
              onChange={(e) => setIsHalfDay(e.target.checked)}
              className="rounded text-primary focus:ring-ring h-4 w-4"
            />
            <span>Apply as Half-Day Leave (0.5 Day)</span>
          </label>

          {isHalfDay && (
            <select
              value={halfDayType}
              onChange={(e) => setHalfDayType(e.target.value as any)}
              className="text-xs rounded-lg border border-input bg-background px-2.5 py-1 font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="first_half">First Half (Morning)</option>
              <option value="second_half">Second Half (Afternoon)</option>
            </select>
          )}
        </div>

        {/* 3. Dates & Duration Calculation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-foreground block mb-1">Start Date *</label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="font-semibold text-foreground block mb-1">End Date *</label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              disabled={isHalfDay}
              required
            />
          </div>
        </div>

        {/* Duration badge */}
        {daysCount > 0 && (
          <div className="p-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-lg flex items-center justify-between text-xs font-semibold text-emerald-900 dark:text-emerald-200 tabular-nums">
            <span>Calculated Duration:</span>
            <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
              {daysCount} {daysCount === 1 ? 'Day' : 'Days'}
            </span>
          </div>
        )}

        {/* 4. Reason */}
        <div>
          <label className="font-semibold text-foreground block mb-1">Reason / Remarks *</label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain the purpose or medical/personal reason for this leave..."
            className="w-full rounded-lg border border-input bg-background p-3 text-xs text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
            required
          />
        </div>

        {/* 5. Supporting Document */}
        <div className="space-y-2.5">
          <label className="font-semibold text-foreground block">Supporting Document (Optional)</label>
          <MediaUpload
            entityType="leave"
            entityId={selectedStaffUid || currentUser.uid}
            allowDocuments={true}
            compact={true}
            label="Upload Certificate / Letter"
            description="Upload PDF, PNG, JPEG or DOCX to Cloudflare R2"
            currentUrl={attachmentUrl}
            onUploadSingle={(item) => setAttachmentUrl(item.url)}
            onError={(msg) => setErrorMsg(msg)}
          />
          <Input
            type="url"
            placeholder="Or paste https://... supporting document URL"
            value={attachmentUrl}
            onChange={(e) => setAttachmentUrl(e.target.value)}
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-border">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
          >
            {submitting ? 'Saving...' : 'Submit Leave for Approval'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
