'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, AlertTriangle, RefreshCw, Play, Smartphone } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDateTimeIST } from '@/lib/utils/date-utils';

interface AdminReminderStatsResponse {
  success: boolean;
  date: string;
  vapidConfigured: boolean;
  activeSubscriptionsCount: number;
  stats: {
    totalLogs: number;
    sentCount: number;
    failedCount: number;
    cancelledCount: number;
    skippedCount: number;
    byStage: {
      first_reminder: number;
      second_reminder: number;
      final_deadline: number;
    };
  };
  failedDeliveries: Array<{
    id: string;
    staffName: string;
    employeeId: string;
    stage: string;
    reason: string;
    httpStatus?: number;
    createdAt: string;
  }>;
}

interface AdminPushReminderSectionProps {
  remindersEnabled: boolean;
  pushEnabled: boolean;
  scheduleTimes: {
    first: string;
    second: string;
    final: string;
  };
  isSuperAdmin: boolean;
  onChange: (next: {
    remindersEnabled: boolean;
    pushEnabled: boolean;
    scheduleTimes: { first: string; second: string; final: string };
  }) => void;
}

export function AdminPushReminderSection({
  remindersEnabled,
  pushEnabled,
  scheduleTimes,
  isSuperAdmin,
  onChange,
}: AdminPushReminderSectionProps) {
  const [stats, setStats] = useState<AdminReminderStatsResponse | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [runningCron, setRunningCron] = useState(false);
  const [runResultMsg, setRunResultMsg] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await fetch('/api/admin/reminders/stats', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success) {
        setStats(data);
      }
    } catch {
      // ignore transient load failure
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleRunReminderCheck = async () => {
    setRunningCron(true);
    setRunResultMsg(null);
    try {
      const res = await fetch('/api/cron/reminders', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Reminder trigger failed.');
      }
      const pushSummary = data.push
        ? `Stage: ${data.push.stage || 'none'} • Sent: ${data.push.notificationsSent} • Failed: ${data.push.failedDeliveries}${data.push.skippedReason ? ` (${data.push.skippedReason})` : ''}`
        : 'Push skipped';
      setRunResultMsg(pushSummary);
      await loadStats();
    } catch (err: any) {
      setRunResultMsg(err?.message || 'Error triggering reminders.');
    } finally {
      setRunningCron(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" /> Android TWA & Web Push Daily Reminders
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Configure automatic IST reminder stages and monitor push notification delivery statistics.
            </CardDescription>
          </div>
          {stats && (
            <Badge variant={stats.vapidConfigured ? 'default' : 'destructive'} className="text-[10px]">
              {stats.vapidConfigured ? 'VAPID Keys Active' : 'VAPID Keys Not Configured'}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="flex items-start gap-3 p-3 bg-muted/40 rounded-lg border border-border">
            <input
              type="checkbox"
              id="remindersEnabled"
              checked={remindersEnabled}
              onChange={(e) =>
                onChange({
                  remindersEnabled: e.target.checked,
                  pushEnabled,
                  scheduleTimes,
                })
              }
              disabled={!isSuperAdmin}
              className="mt-1 h-4 w-4 rounded text-primary focus:ring-ring"
            />
            <div>
              <label htmlFor="remindersEnabled" className="font-semibold text-foreground block cursor-pointer">
                Enable Automatic Daily Reminders
              </label>
              <p className="text-muted-foreground text-[11px]">
                Master switch for scheduled daily report reminders in Asia/Kolkata timezone.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-muted/40 rounded-lg border border-border">
            <input
              type="checkbox"
              id="pushEnabled"
              checked={pushEnabled}
              onChange={(e) =>
                onChange({
                  remindersEnabled,
                  pushEnabled: e.target.checked,
                  scheduleTimes,
                })
              }
              disabled={!isSuperAdmin || !remindersEnabled}
              className="mt-1 h-4 w-4 rounded text-primary focus:ring-ring"
            />
            <div>
              <label htmlFor="pushEnabled" className="font-semibold text-foreground block cursor-pointer">
                Enable Android / Web Push Notifications
              </label>
              <p className="text-muted-foreground text-[11px]">
                Dispatches native Android notification shade alerts for unsubmitted staff reports.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label className="font-semibold text-foreground block mb-1">1st Reminder (IST)</label>
            <Input
              type="time"
              value={scheduleTimes.first}
              disabled={!isSuperAdmin || !remindersEnabled}
              onChange={(e) =>
                onChange({
                  remindersEnabled,
                  pushEnabled,
                  scheduleTimes: { ...scheduleTimes, first: e.target.value },
                })
              }
            />
            <span className="text-[11px] text-muted-foreground mt-1 block">Default: 18:00 (6:00 PM)</span>
          </div>

          <div>
            <label className="font-semibold text-foreground block mb-1">2nd Reminder (IST)</label>
            <Input
              type="time"
              value={scheduleTimes.second}
              disabled={!isSuperAdmin || !remindersEnabled}
              onChange={(e) =>
                onChange({
                  remindersEnabled,
                  pushEnabled,
                  scheduleTimes: { ...scheduleTimes, second: e.target.value },
                })
              }
            />
            <span className="text-[11px] text-muted-foreground mt-1 block">Default: 18:45 (6:45 PM)</span>
          </div>

          <div>
            <label className="font-semibold text-foreground block mb-1">Final Deadline Reminder (IST)</label>
            <Input
              type="time"
              value={scheduleTimes.final}
              disabled={!isSuperAdmin || !remindersEnabled}
              onChange={(e) =>
                onChange({
                  remindersEnabled,
                  pushEnabled,
                  scheduleTimes: { ...scheduleTimes, final: e.target.value },
                })
              }
            />
            <span className="text-[11px] text-muted-foreground mt-1 block">Default: 19:00 (7:00 PM)</span>
          </div>
        </div>

        {/* Delivery Stats & Manual Trigger */}
        <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-foreground flex items-center gap-1.5">
              <Smartphone className="h-4 w-4 text-primary" />
              Today&apos;s Push Delivery Overview {stats?.date ? `(${stats.date})` : ''}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={loadStats}
                disabled={loadingStats}
                className="h-8 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loadingStats ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRunReminderCheck}
                disabled={runningCron}
                className="h-8 text-xs font-semibold"
              >
                <Play className="h-3.5 w-3.5 mr-1" />
                {runningCron ? 'Checking...' : 'Run Reminder Check'}
              </Button>
            </div>
          </div>

          {runResultMsg && (
            <div className="p-2.5 rounded-lg bg-background border border-border text-[11px] font-medium text-foreground">
              {runResultMsg}
            </div>
          )}

          {stats && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-lg bg-background border border-border">
                  <span className="text-[11px] text-muted-foreground block">Registered Devices</span>
                  <span className="text-base font-bold text-foreground tabular-nums">
                    {stats.activeSubscriptionsCount}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-background border border-border">
                  <span className="text-[11px] text-muted-foreground block">Delivered Today</span>
                  <span className="text-base font-bold text-emerald-700 tabular-nums">
                    {stats.stats.sentCount}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-background border border-border">
                  <span className="text-[11px] text-muted-foreground block">Stopped (Submitted)</span>
                  <span className="text-base font-bold text-foreground tabular-nums">
                    {stats.stats.cancelledCount}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-background border border-border">
                  <span className="text-[11px] text-muted-foreground block">Failed Deliveries</span>
                  <span className="text-base font-bold text-destructive tabular-nums">
                    {stats.stats.failedCount}
                  </span>
                </div>
              </div>

              {stats.failedDeliveries.length > 0 ? (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-semibold text-destructive flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" /> Failed Notification Deliveries
                  </p>
                  <div className="max-h-44 overflow-y-auto rounded-lg border border-destructive/20 bg-background divide-y divide-border">
                    {stats.failedDeliveries.map((item) => (
                      <div key={item.id} className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                        <div>
                          <span className="font-semibold text-foreground">{item.staffName}</span>{' '}
                          <span className="text-muted-foreground font-mono">({item.employeeId})</span>{' '}
                          <Badge variant="outline" className="text-[10px] ml-1">{item.stage}</Badge>
                          <p className="text-destructive mt-0.5">{item.reason}</p>
                        </div>
                        <span className="text-muted-foreground shrink-0">{formatDateTimeIST(item.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  No failed push deliveries recorded for {stats.date}.
                </p>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
