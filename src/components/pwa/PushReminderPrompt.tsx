'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, X, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getBrowserNotificationPermission,
  getExistingPushSubscription,
  isPushSupported,
  saveSubscriptionToServer,
  subscribeCurrentDeviceForPush,
} from '@/lib/push/client-push';
import type { UserProfile } from '@/types';

const DISMISS_STORAGE_KEY = 'agricart_push_prompt_dismissed_v1';

interface PushReminderPromptProps {
  user: UserProfile;
}

export function PushReminderPrompt({ user }: PushReminderPromptProps) {
  const [visible, setVisible] = useState(false);
  const [vapidPublicKey, setVapidPublicKey] = useState('');
  const [deadlineLabel, setDeadlineLabel] = useState('7:00 PM');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enabledSuccess, setEnabledSuccess] = useState(false);

  useEffect(() => {
    // Only show prompt to staff members when reminders aren't explicitly disabled
    if (user.role !== 'staff') return;
    if (user.notificationPreferences?.dailyReportRemindersEnabled === false) return;
    if (!isPushSupported()) return;

    const permission = getBrowserNotificationPermission();
    // Never nag if user denied or previously dismissed banner
    if (permission === 'denied') return;
    try {
      const dismissed = localStorage.getItem(DISMISS_STORAGE_KEY);
      if (dismissed === 'true' && permission !== 'granted') return;
    } catch {
      // ignore storage errors
    }

    let cancelled = false;

    const init = async () => {
      try {
        const res = await fetch('/api/push/config', { cache: 'no-store' });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!data.configured || !data.publicKey || !data.pushRemindersEnabled) return;

        setVapidPublicKey(data.publicKey);
        if (data.deadlineDisplay) {
          setDeadlineLabel(data.deadlineDisplay);
        }

        const existingSub = await getExistingPushSubscription();

        // If user already granted OS/browser permission AND hasn't registered this device on server yet,
        // silently sync subscription without showing a banner.
        if (permission === 'granted') {
          if (existingSub) {
            const raw = existingSub.toJSON();
            if (raw.endpoint && raw.keys?.p256dh && raw.keys?.auth && data.activeDevicesCount === 0) {
              await saveSubscriptionToServer({
                endpoint: raw.endpoint,
                keys: { p256dh: raw.keys.p256dh, auth: raw.keys.auth },
              }).catch(() => {});
            }
          }
          return;
        }

        if (!cancelled) {
          setVisible(true);
        }
      } catch {
        // Silent fail so main workspace stays uninterrupted
      }
    };

    init();
    return () => {
      cancelled = true;
    };
  }, [user.role, user.uid, user.notificationPreferences?.dailyReportRemindersEnabled]);

  const handleEnable = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const { json } = await subscribeCurrentDeviceForPush(vapidPublicKey);
      await saveSubscriptionToServer(json);
      try {
        localStorage.removeItem(DISMISS_STORAGE_KEY);
      } catch {}
      setEnabledSuccess(true);
      setTimeout(() => setVisible(false), 3000);
    } catch (err: any) {
      setError(err?.message || 'Unable to enable notifications.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, 'true');
    } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Daily report reminder notifications"
      className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-foreground shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            {enabledSuccess ? <CheckCircle2 className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
          </div>
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">
              {enabledSuccess ? 'Daily Report Reminders Enabled' : 'Enable Daily Report Reminders'}
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {enabledSuccess
                ? 'This device will receive native Android & browser notifications until your report is submitted.'
                : `Receive automatic reminders before the ${deadlineLabel} IST deadline even when the app is closed.`}
            </p>
            {error && <p className="text-xs font-medium text-destructive">{error}</p>}
          </div>
        </div>

        {!enabledSuccess && (
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <Button
              type="button"
              size="sm"
              onClick={handleEnable}
              disabled={submitting}
              className="h-8 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Enabling...
                </>
              ) : (
                'Enable Notifications'
              )}
            </Button>
            <Link
              href="/staff/profile"
              className="text-xs font-medium text-muted-foreground hover:text-foreground px-2 py-1"
            >
              Settings
            </Link>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss reminder prompt"
              className="rounded-md p-1 text-muted-foreground hover:bg-emerald-100/80 hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
