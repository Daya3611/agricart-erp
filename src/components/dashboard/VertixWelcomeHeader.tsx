'use client';

import React from 'react';
import { UserProfile } from '@/types';

interface VertixWelcomeHeaderProps {
  user: UserProfile | null;
  subtitle?: string;
  employeeId?: string;
  departmentName?: string;
  centerName?: string;
  submissionDeadline?: string;
}

export function VertixWelcomeHeader({
  user,
  subtitle,
  employeeId,
  departmentName,
  centerName,
  submissionDeadline,
}: VertixWelcomeHeaderProps) {
  const displayName = user?.fullName || 'Team Member';
  const empId = employeeId || user?.employeeId;
  const dept = departmentName || user?.departmentName;
  const center = centerName || (user?.assignedCenterNames && user.assignedCenterNames[0]);

  return (
    <div className="space-y-1.5 min-w-0">
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
        {displayName}
      </h1>
      <p className="text-xs sm:text-sm text-muted-foreground">
        {subtitle || 'Daily field operations, reporting progress, and compliance status'}
      </p>

      {(empId || dept || center || submissionDeadline) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
          {empId && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-card border border-border text-foreground font-mono font-medium text-[11px] tabular-nums">
              {empId}
            </span>
          )}
          {dept && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-card border border-border text-muted-foreground font-medium text-[11px]">
              {dept}
            </span>
          )}
          {center && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-card border border-border text-muted-foreground font-medium text-[11px]">
              {center}
            </span>
          )}
          {submissionDeadline && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary-light border border-[#CDE7D4] dark:border-[#1F3D2A] text-primary-dark dark:text-[#4ade80] font-semibold text-[11px] tabular-nums">
              Deadline: {submissionDeadline}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
