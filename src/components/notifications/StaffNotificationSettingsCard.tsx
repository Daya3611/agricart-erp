'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  Send,
  Loader2,
  Clock,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTimeIST } from '@/lib/utils/date-utils';
import {
  getBrowserNotificationPermission,
  isPushSupported,
  saveSubscriptionToServer,
  subscribeCurrentDeviceForPush,
  unsubscribeCurrentDeviceFromServer,
} from '@/lib/push/client-push';

interface PushDeviceInfo {
  id: string;
  deviceLabel: string;
  isTwa: boolean;
  active: boolean;
  lastSuccessfulDeliveryAt?: string;
  updatedAt: string;
}

interface PushConfigResponse {
  configured: boolean;
  publicKey: string;
  pushRemindersEnabled: boolean;
  userEnabled: boolean;
  scheduleTimes: { first: string; second: string; final: string };
  deadlineDisplay: string;
  activeDevicesCount: number;
  devices: PushDeviceInfo[];
  lastReminderReceivedAt: string | null;
}

export function StaffNotificationSettingsCard() {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<PushConfigResponse | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [working, setWorking] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      setPermission(isPushSupported() ? getBrowserNotificationPermission() : 'unsupported');
      const res = await fetch('/api/push/config', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success) {
        setConfig(data);
      }
    } catch {
      // Keep graceful state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleToggleUserPreference = async (nextEnabled: boolean) => {
    setWorking(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/push/subscribe', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dailyReportRemindersEnabled: nextEnabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update preference.');
      setConfig((prev) => (prev ? { ...prev, userEnabled: nextEnabled } : prev));
      setFeedback({
        type: 'success',
        text: nextEnabled
          ? 'Daily report reminders enabled for your account.'
          : 'Daily report reminders paused for your account.',
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to update preference.' });
    } finally {
      setWorking(false);
    }
  };

  const handleEnableDevicePush = async () => {
    if (!config?.publicKey) {
      setFeedback({
        type: 'error',
        text: 'Push notifications are not configured on the server yet (missing VAPID key).',
      });
      return;
    }

    setWorking(true);
    setFeedback(null);
    try {
      const { json } = await subscribeCurrentDeviceForPush(config.publicKey);
      await saveSubscriptionToServer(json);
      setPermission(getBrowserNotificationPermission());
      setFeedback({
        type: 'success',
        text: 'Device registered for Android/Web push notifications.',
      });
      await loadConfig();
    } catch (err: any) {
      setPermission(getBrowserNotificationPermission());
      setFeedback({
        type: 'error',
        text: err?.message || 'Could not enable notifications on this device.',
      });
    } finally {
      setWorking(false);
    }
  };

  const handleDeactivateDevice = async (subscriptionId?: string) => {
    setWorking(true);
    setFeedback(null);
    try {
      if (subscriptionId) {
        const res = await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscriptionId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to remove device.');
      } else {
        await unsubscribeCurrentDeviceFromServer();
      }
      setFeedback({ type: 'success', text: 'Device push registration removed.' });
      await loadConfig();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to remove device.' });
    } finally {
      setWorking(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/push/test', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'Test notification failed.');
      }
      setFeedback({
        type: 'success',
        text: data.message || 'Test push notification dispatched to your registered device(s).',
      });
      await loadConfig();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to send test notification.' });
    } finally {
      setTesting(false);
    }
  };

  const activeDevices = config?.devices.filter((d) => d.active) || [];

  const permissionBadge = () => {
    if (permission === 'unsupported') {
      return <Badge variant="outline" className="text-[10px]">Browser Unsupported</Badge>;
    }
    if (permission === 'granted') {
      return <Badge variant="default" className="text-[10px]">Granted</Badge>;
    }
    if (permission === 'denied') {
      return <Badge variant="destructive" className="text-[10px]">Blocked in Settings</Badge>;
    }
    return <Badge variant="secondary" className="text-[10px]">Not Enabled Yet</Badge>;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <Bell className="h-4 w-4 text-primary" /> Daily Report Push Notifications
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Automatic reminders sent before your daily reporting deadline even when the app is closed.
            </CardDescription>
          </div>
          {permissionBadge()}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 text-xs">
        {feedback && (
          <div
            className={`p-3 rounded-lg border flex items-center gap-2 font-medium ${
              feedback.type === 'success'
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-destructive/10 border-destructive/20 text-destructive'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {loading ? (
          <div className="py-4 text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Checking notification status...
          </div>
        ) : (
          <>
            {/* Preference Switch Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20">
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  {config?.userEnabled !== false ? (
                    <Bell className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <BellOff className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                  Daily Report Reminders
                </p>
                <p className="text-muted-foreground text-[11px]">
                  Scheduled around {config?.scheduleTimes?.first || '18:00'}, {config?.scheduleTimes?.second || '18:45'}, and {config?.deadlineDisplay || '7:00 PM'} IST unless report is submitted.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant={config?.userEnabled !== false ? 'default' : 'outline'}
                  disabled={working}
                  onClick={() => handleToggleUserPreference(!(config?.userEnabled !== false))}
                  className="h-8 text-xs font-semibold"
                >
                  {config?.userEnabled !== false ? 'On' : 'Off'}
                </Button>
              </div>
            </div>

            {/* Device & Last Reminder Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg border border-border bg-background space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5" /> Registered Device Status
                </span>
                <p className="font-bold text-foreground tabular-nums">
                  {activeDevices.length > 0
                    ? `${activeDevices.length} Active Device${activeDevices.length === 1 ? '' : 's'}`
                    : 'No Device Registered'}
                </p>
              </div>

              <div className="p-3 rounded-lg border border-border bg-background space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> Last Reminder Received
                </span>
                <p className="font-bold text-foreground">
                  {config?.lastReminderReceivedAt
                    ? formatDateTimeIST(config.lastReminderReceivedAt)
                    : 'None recorded yet'}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                size="sm"
                onClick={handleEnableDevicePush}
                disabled={working || !config?.configured || permission === 'unsupported'}
                className="h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs"
              >
                {working ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Bell className="h-3.5 w-3.5 mr-1.5" />
                )}
                {activeDevices.length > 0 ? 'Refresh This Device Push' : 'Enable Push on This Device'}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleSendTest}
                disabled={testing || activeDevices.length === 0 || !config?.configured}
                className="h-9 font-semibold text-xs"
              >
                {testing ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5 mr-1.5" />
                )}
                Send Test Notification
              </Button>
            </div>

            {permission === 'denied' && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                Notifications are blocked at the browser or Android app level. Open Android App Settings → Notifications for AgriNex / Chrome and allow notifications to receive reminders.
              </p>
            )}

            {activeDevices.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Active Subscribed Devices
                </p>
                <div className="divide-y divide-border rounded-lg border border-border">
                  {activeDevices.map((device) => (
                    <div
                      key={device.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">
                          {device.deviceLabel}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Updated: {formatDateTimeIST(device.updatedAt)}
                          {device.lastSuccessfulDeliveryAt
                            ? ` • Last delivery: ${formatDateTimeIST(device.lastSuccessfulDeliveryAt)}`
                            : ''}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={working}
                        onClick={() => handleDeactivateDevice(device.id)}
                        className="h-7 px-2 text-muted-foreground hover:text-destructive shrink-0"
                        title="Deactivate this device"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
