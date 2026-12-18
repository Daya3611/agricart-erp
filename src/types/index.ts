export * from '@/lib/firebase/collections';
export * from './field-activity';
export type { MediaEntityType, MediaRecord, MediaStorageProvider } from '@/lib/storage/media-types';

export type UserRole = 'super_admin' | 'admin' | 'manager' | 'staff';

export type AccountStatus = 'active' | 'inactive' | 'pending_setup' | 'deactivated';

export type InvitationStatus = 'pending' | 'sent' | 'accepted';

export interface UserProfile {
  uid: string; // Firebase Auth UID
  employeeId: string; // Human-readable business identifier e.g. AGRI-EMP-0001
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  departmentId: string;
  departmentName?: string;
  assignedCenterIds: string[];
  assignedCenterNames?: string[];
  reportingManagerUid?: string;
  reportingManagerName?: string;
  designation: string;
  emergencyContact?: string;
  bio?: string;
  avatarUrl?: string;
  avatarMediaId?: string;
  avatarObjectKey?: string;
  joiningDate?: string | null; // YYYY-MM-DD
  workScheduleId?: string;
  accountStatus: AccountStatus;
  invitationStatus?: InvitationStatus;
  notificationPreferences?: {
    dailyReportRemindersEnabled: boolean;
    updatedAt?: string;
  };
  createdByUid?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export type EmployeeProfile = UserProfile;

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  managerUids: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Center {
  id: string;
  name: string;
  code: string;
  address: string;
  locationDetails: string;
  departmentId: string;
  departmentName?: string;
  assignedStaffUids: string[];
  logoUrl?: string;
  photoUrl?: string;
  photoMediaId?: string;
  photoObjectKey?: string;
  mediaIds?: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ReportStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'correction_requested'
  | 'edit_requested'
  | 'resubmitted'
  | 'approved'
  | 'rejected';

export interface ReportAttachment {
  id: string;
  reportId: string;
  staffUid: string;
  storagePath: string;
  downloadUrl?: string;
  objectKey?: string;
  r2ObjectKey?: string;
  mediaId?: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  caption?: string;
  uploadedByUid: string;
  uploadedAt: string;
}

export interface ReportComment {
  id: string;
  reportId: string;
  authorUid: string;
  authorName: string;
  authorRole: UserRole;
  comment: string;
  createdAt: string;
}

export interface ReportRevision {
  id: string;
  reportId: string;
  revisionNumber: number;
  previousData: Partial<DailyReport>;
  updatedData: Partial<DailyReport>;
  editorUid: string;
  editorName: string;
  createdAt: string;
}

export interface EditRequestRecord {
  id: string;
  reportId: string;
  reason: string;
  instructions?: string;
  requesterUid: string;
  requesterName: string;
  requesterRole: string;
  requestedAt: string;
  status: 'pending' | 'resolved';
  resolvedAt?: string;
}

export interface ApprovalHistoryRecord {
  reviewerUid: string;
  reviewerName: string;
  reviewerRole: string;
  decision: 'approved' | 'rejected';
  decidedAt: string;
  comments?: string;
  revisionNumber: number;
}

export interface DailyReport {
  id: string;
  staffUid: string;
  employeeId: string;
  staffName: string;
  staffEmail: string;
  departmentId: string;
  departmentName: string;
  centerId: string;
  centerName: string;
  reportDate: string; // YYYY-MM-DD
  workLocation: string;
  workStartTime?: string;
  workEndTime?: string;
  activities: string;
  completedTasks: string;
  farmersVisited: number;
  meetingsConducted: number;
  achievements?: string;
  challenges?: string;
  pendingWork?: string;
  supportRequired?: string;
  nextDayPlan?: string;
  remarks?: string;
  attachments: ReportAttachment[];
  status: ReportStatus;
  isLate?: boolean;
  hasLeaveConflict?: boolean;
  conflictDetails?: string;
  submittedAt?: string;
  resubmittedAt?: string;
  reviewerUid?: string;
  reviewerName?: string;
  reviewedAt?: string;
  reviewComments?: string;
  revisionNumber: number;
  editRequest?: EditRequestRecord;
  editRequestHistory?: EditRequestRecord[];
  lastApproval?: ApprovalHistoryRecord;
  approvalHistory?: ApprovalHistoryRecord[];
  crpCode?: string;
  blockTaluka?: string;
  fieldReport?: any;
  activitiesList?: any[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkSchedule {
  id: string;
  name: string;
  workingDays: Array<number | string>; // 0 = Sun..6 = Sat or 'Mon'..'Sat'
  deadline?: string; // HH:mm format, e.g., "19:00"
  dailyCutoffTime?: string; // HH:mm format, e.g., "19:00"
  graceMinutes?: number;
  timezone?: string; // default "Asia/Kolkata"
  reminderPolicy?: {
    initialReminderTime: string; // HH:mm format
    subsequentIntervalHours: number;
    maxAttempts: number;
    escalateToManager: boolean;
  };
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Holiday {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  applicableDepartmentIds: string[]; // empty array = all departments
  applicableCenterIds: string[]; // empty array = all centers
  createdAt: string;
}

export type LeaveType =
  | 'casual'
  | 'sick'
  | 'earned'
  | 'unpaid'
  | 'half_day'
  | 'maternity'
  | 'paternity'
  | 'compensatory'
  | 'other';

export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'draft' | 'cancelled';

export interface LeaveAuditEntry {
  status: LeaveStatus;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  timestamp: string;
  note?: string;
}

export interface LeaveRecord {
  id: string;
  staffUid: string;
  employeeId: string;
  staffName: string;
  staffEmail?: string;
  departmentId: string;
  departmentName?: string;
  centerId: string;
  centerName?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  daysCount: number;
  isHalfDay?: boolean;
  halfDayType?: 'first_half' | 'second_half';
  leaveType: LeaveType;
  approvalStatus: LeaveStatus;
  reason: string;
  attachmentUrl?: string;
  enteredByUid: string;
  enteredByName: string;
  enteredByRole: UserRole;
  approvedByUid?: string;
  approvedByName?: string;
  approvedAt?: string;
  rejectedByUid?: string;
  rejectedByName?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  auditHistory?: LeaveAuditEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyReportDay {
  date: string; // YYYY-MM-DD
  dayNumber: number; // 1-31
  dayOfWeek: string; // e.g. "Monday"
  dailyActivity: string;
  reportStatus:
  | 'Submitted'
  | 'Approved'
  | 'Under Review'
  | 'Correction Requested'
  | 'On Leave'
  | 'Holiday'
  | 'Weekly Off'
  | 'In Progress'
  | 'Present'
  | 'Upcoming'
  | 'Missing';
  submissionTime: string;
  reviewStatus: string;
  remarks: string;
  reportId?: string;
  leaveId?: string;
  leaveType?: LeaveType;
  farmersVisited?: number;
  meetingsConducted?: number;
  hasConflict?: boolean;
  conflictDetails?: string;
  attachments?: ReportAttachment[];
}

export interface MonthlyReportSummary {
  employee: {
    uid: string;
    employeeId: string;
    fullName: string;
    email: string;
    designation: string;
    departmentName: string;
    centerId?: string;
    centerName: string;
    avatarUrl?: string;
    centerLogoUrl?: string;
  };
  year: number;
  month: number;
  monthName: string;
  generatedAt: string;
  stats: {
    totalCalendarDays: number;
    totalWorkingDays?: number;
    elapsedWorkingDays?: number;
    submittedReportDays: number;
    approvedReportDays: number;
    missingReportDays: number;
    missingAttendanceDays?: number;
    absentDays?: number;
    upcomingDays?: number;
    attendancePercentage?: number | null;
    approvedLeaveDays: number;
    pendingReviewDays: number;
    correctionRequestedDays: number;
    conflictDays: number;
    totalFarmersVisited: number;
    totalMeetingsConducted: number;
  };
  days: MonthlyReportDay[];
}

export type ReminderType = 'initial' | 'followup' | 'final' | 'manager_escalation';

export interface ReminderLog {
  id: string;
  staffUid: string;
  staffName: string;
  staffEmail: string;
  reportDate: string;
  reminderType: ReminderType;
  attemptNumber: number;
  idempotencyKey: string;
  status: 'sent' | 'failed' | 'skipped';
  sentAt: string;
  errorMessage?: string;
  createdAt: string;
}

export type EmailType =
  | 'staff_invitation'
  | 'password_setup'
  | 'password_reset'
  | 'report_submitted'
  | 'report_approved'
  | 'correction_requested'
  | 'daily_reminder'
  | 'final_reminder'
  | 'manager_escalation'
  | 'admin_notification';

export type EmailDeliveryStatus = 'queued' | 'accepted' | 'delivered' | 'bounced' | 'failed';

export interface EmailLog {
  id: string;
  recipient: string;
  emailType: EmailType;
  staffUid?: string;
  reportId?: string;
  providerMessageId?: string;
  deliveryStatus: EmailDeliveryStatus;
  attemptCount: number;
  errorMessage?: string;
  subject: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  resourceType: 'user' | 'report' | 'department' | 'center' | 'settings' | 'schedule' | 'holiday' | 'leave' | 'auth' | 'system' | 'system_settings' | 'media' | 'push_notification' | 'push_subscription';
  resourceId: string;
  details?: string;
  previousValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  createdAt: string;
}



export interface OrganizationDetails {
  companyName: string;
  companyLogoUrl?: string;
  companyLogoKey?: string;
  companyLogoMediaId?: string;
  address?: string;
  phone?: string;
  email?: string;
  footerText?: string;
}

export interface GlobalReportingConfig {
  timezone: string; // 'Asia/Kolkata'
  reportingPeriod: 'calendar_month' | 'cut_off_25th' | 'custom_range';
  submissionDeadline: string; // '19:00'
  allowLateSubmissions: boolean;
  workingDays: number[]; // [1, 2, 3, 4, 5, 6] (1=Monday..6=Saturday)
  holidays: Array<{ date: string; name: string }>;
  requireAttendanceForActivity: boolean;
  minActivitiesPerDay: number;
  maxDailyActivitySlots: number; // 20
  leaveCountsAsWorkingDay: boolean;
  includeLeaveInMissingReports: boolean;

  // Export & Privacy Controls
  includePhotosInExports: boolean;
  includeGpsInExports: boolean;
  gpsVisibleToAdmin: boolean;

  // Format preferences
  pdfSettings: {
    showOrgHeader: boolean;
    headerTitle: string;
    footerText: string;
    showSignatures: boolean;
  };
  docxSettings: {
    headerTitle: string;
    includeTableOfContents: boolean;
  };
  excelSettings: {
    freezePanes: boolean;
    autoFilter: boolean;
    highlightMissingDays: boolean;
    includeReviewHistory: boolean;
  };

  // Activity field rules
  requiredActivityFields: {
    farmerName: boolean;
    village: boolean;
    observations: boolean;
    photoEvidence: boolean;
  };

  // Permissions
  exportPermissions: {
    allowStaffExcelExport: boolean;
    allowStaffPdfExport: boolean;
    allowStaffDocxExport: boolean;
  };

  organization: OrganizationDetails;
}

export interface SystemSettings {
  id: 'global';
  companyName: string;
  companyLogoUrl?: string;
  companyLogoKey?: string;
  companyLogoMediaId?: string;
  reportingSettings: {
    defaultDeadline: string; // "19:00"
    allowLateSubmissions: boolean;
    requirePhotos: boolean;
    maxPhotosPerReport: number;
    maxVideosPerReport: number;
    maxPhotoSizeBytes: number; // e.g. 10 * 1024 * 1024
    maxVideoSizeBytes: number; // e.g. 100 * 1024 * 1024
  };
  reminderSettings: {
    enabled: boolean;
    pushEnabled?: boolean;
    cronSchedule: string; // "0 19 * * *"
    defaultTimezone: string; // "Asia/Kolkata"
    scheduleTimes?: {
      first: string; // "18:00"
      second: string; // "18:45"
      final: string; // "19:00"
    };
    useNormalPriority?: boolean;
    initialReminderDelayMinutes: number;
    maxAttempts: number;
    escalateToManager: boolean;
  };
  emailSettings: {
    fromEmail: string;
    fromName: string;
  };
  reportingConfig?: GlobalReportingConfig;
  updatedByUid?: string;
  updatedAt: string;
}

export interface StaffWorkStats {
  todayActivitiesCount: number;
  todayActivitiesFormatted: string; // e.g. "08"
  workingDaysAttended: number; // e.g. 18
  workingDaysScheduled: number; // e.g. 26
  workingDaysFormatted: string; // e.g. "18 / 26"
  monthlyActivitiesCount: number; // e.g. 42
}

export interface DashboardStats {
  totalActiveStaff: number;
  scheduledStaffToday: number;
  reportsExpectedToday: number;
  reportsSubmittedToday: number;
  missingReportsToday: number;
  onLeaveToday?: number;
  overdueReports: number;
  awaitingApprovalCount: number;
  correctionRequestedCount: number;
  approvedReportsCount: number;
  dailySubmissionRate: number; // percentage 0-100
  deptCompletionRates: Array<{ id: string; name: string; total: number; submitted: number; rate: number }>;
  centerCompletionRates: Array<{ id: string; name: string; total: number; submitted: number; rate: number }>;
  recentActivities: AuditLog[];
  weeklyTrends: Array<{ date: string; submitted: number; missing: number; expected: number }>;
  monthlyTrends: Array<{ month: string; submitted: number; missing: number; rate: number }>;
}

export interface FilterParams {
  datePreset?: 'all' | 'today' | 'yesterday' | 'last7' | 'last30' | 'this_month' | 'fy' | 'custom';
  startDate?: string;
  endDate?: string;
  departmentId?: string;
  centerId?: string;
  staffUid?: string;
  status?: ReportStatus | 'all' | 'missing' | 'overdue';
  searchQuery?: string;
}

export type PushReminderStage = 'first_reminder' | 'second_reminder' | 'final_deadline';

export interface PushSubscriptionRecord {
  id: string;
  staffUid: string;
  employeeId: string;
  staffName: string;
  centerId?: string;
  departmentId?: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent?: string;
  platform?: string;
  isTwa?: boolean;
  deviceLabel?: string;
  active: boolean;
  failureCount: number;
  lastError?: string;
  lastSuccessfulDeliveryAt?: string;
  lastFailureAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PushDeliveryLog {
  id: string;
  idempotencyKey: string;
  staffUid: string;
  employeeId: string;
  staffName: string;
  centerId?: string;
  reportDate: string;
  stage: PushReminderStage;
  title: string;
  body: string;
  subscriptionId?: string;
  status: 'sent' | 'failed' | 'skipped' | 'cancelled';
  reason?: string;
  httpStatus?: number;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}
