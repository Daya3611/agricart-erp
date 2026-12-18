'use client';

import React, { useEffect, useState } from 'react';
import { Mail, RefreshCw } from 'lucide-react';
import { EmailLog } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  RecordCard,
  RecordCardHeader,
  RecordCardTitle,
  RecordCardSubtitle,
  RecordCardContent,
  RecordCardRow,
} from '@/components/ui/record-card';

export default function AdminEmailLogsPage() {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmailLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/email-logs?limit=100');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load email logs');
      if (data.logs) {
        setLogs(data.logs);
      }
    } catch (err: any) {
      console.error('Failed to fetch email logs:', err);
      setError(err.message || 'Unable to load email logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmailLogs();
  }, []);

  const statusBadges: Record<string, { label: string; variant: any }> = {
    delivered: { label: 'Delivered', variant: 'default' },
    accepted: { label: 'Queued / Accepted', variant: 'info' },
    bounced: { label: 'Bounced', variant: 'destructive' },
    failed: { label: 'Failed', variant: 'destructive' },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary shrink-0" /> Transactional Email Delivery Logs
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Audit invitation emails, daily report reminders, manager escalations, and approval notifications.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchEmailLogs} disabled={loading} className="w-full sm:w-auto">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-xs font-medium text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold text-foreground">
            Email Delivery Audit Trail ({logs.length})
          </CardTitle>
          <CardDescription>Tracks message IDs, attempt counts, and provider delivery status</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="p-8 text-center text-xs text-muted-foreground">Loading email logs...</div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">No email delivery logs recorded yet.</div>
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="md:hidden space-y-3">
                {logs.map((log) => (
                  <RecordCard key={log.id}>
                    <RecordCardHeader>
                      <div className="min-w-0">
                        <RecordCardTitle>{log.recipient}</RecordCardTitle>
                        <RecordCardSubtitle className="tabular-nums">
                          {new Date(log.createdAt).toLocaleString('en-IN')}
                        </RecordCardSubtitle>
                      </div>
                      <Badge variant={statusBadges[log.deliveryStatus]?.variant || 'secondary'} className="shrink-0">
                        {statusBadges[log.deliveryStatus]?.label || log.deliveryStatus}
                      </Badge>
                    </RecordCardHeader>
                    <RecordCardContent>
                      <RecordCardRow label="Type" value={<span className="uppercase text-primary">{log.emailType.replace(/_/g, ' ')}</span>} />
                      <RecordCardRow label="Subject" value={log.subject} />
                      <RecordCardRow
                        label="Message ID"
                        value={<span className="font-mono text-[11px]">{log.providerMessageId || 'N/A'}</span>}
                      />
                    </RecordCardContent>
                  </RecordCard>
                ))}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Recipient</TableHead>
                      <TableHead>Email Type</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Message ID</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs font-semibold text-foreground whitespace-nowrap tabular-nums">
                          {new Date(log.createdAt).toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-foreground">{log.recipient}</TableCell>
                        <TableCell className="text-xs font-semibold text-primary uppercase">
                          {log.emailType.replace(/_/g, ' ')}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{log.subject}</TableCell>
                        <TableCell>
                          <Badge variant={statusBadges[log.deliveryStatus]?.variant || 'secondary'}>
                            {statusBadges[log.deliveryStatus]?.label || log.deliveryStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs font-mono text-muted-foreground">
                          {log.providerMessageId || 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
