'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { AuditLog } from '@/types';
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

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/audit-logs?limit=100');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load audit logs');
      if (data.logs) {
        setLogs(data.logs);
      }
    } catch (err: any) {
      console.error('Failed to fetch audit logs:', err);
      setError(err.message || 'Unable to load audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary shrink-0" /> Administrative Audit Trail
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Immutable system log recording user actions, report submissions, status reviews, and administrative changes.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading} className="w-full sm:w-auto">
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
            System Audit Logs ({logs.length})
          </CardTitle>
          <CardDescription>Security and administrative compliance record</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="p-8 text-center text-xs text-muted-foreground">Loading audit logs...</div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">No audit events recorded yet.</div>
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="md:hidden space-y-3">
                {logs.map((log) => (
                  <RecordCard key={log.id}>
                    <RecordCardHeader>
                      <div className="min-w-0">
                        <RecordCardTitle>{log.actorName}</RecordCardTitle>
                        <RecordCardSubtitle className="capitalize">
                          {log.actorRole.replace('_', ' ')} • {new Date(log.createdAt).toLocaleString('en-IN')}
                        </RecordCardSubtitle>
                      </div>
                      <Badge variant="default" className="uppercase text-[10px] shrink-0">
                        {log.action.replace(/_/g, ' ')}
                      </Badge>
                    </RecordCardHeader>
                    <RecordCardContent>
                      <RecordCardRow label="Resource" value={<span className="capitalize">{log.resourceType}</span>} />
                      <p className="text-xs text-muted-foreground pt-1 leading-relaxed break-words">
                        {log.details}
                      </p>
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
                      <TableHead>Actor / User</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Resource Type</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs font-semibold text-foreground whitespace-nowrap tabular-nums">
                          {new Date(log.createdAt).toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell>
                          <p className="font-semibold text-foreground text-xs">{log.actorName}</p>
                          <p className="text-[11px] text-muted-foreground capitalize">{log.actorRole.replace('_', ' ')}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="default" className="uppercase text-[10px]">
                            {log.action.replace(/_/g, ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-medium text-muted-foreground capitalize">
                          {log.resourceType}
                        </TableCell>
                        <TableCell className="text-xs text-foreground">{log.details}</TableCell>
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
