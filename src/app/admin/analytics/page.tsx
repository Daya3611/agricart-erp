'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, FileSpreadsheet, FileText } from 'lucide-react';
import { DashboardStats, DailyReport } from '@/types';
import { AnalyticsCharts } from '@/components/dashboard/AnalyticsCharts';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { exportReportsToCSV, exportReportsToPDF } from '@/lib/utils/export-utils';

export default function AdminAnalyticsPage() {
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/reports').then((res) => res.json()),
      fetch('/api/analytics').then((res) => res.json()),
    ])
      .then(([repData, statsData]) => {
        if (repData.reports) setReports(repData.reports);
        if (statsData.stats) setStats(statsData.stats);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary shrink-0" /> Analytics &amp; Organizational Reports
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Analyze staff submission trends, department productivity, evidence availability, and export records.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => exportReportsToCSV(reports)}>
            <FileSpreadsheet className="h-4 w-4 text-primary" /> Export All CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportReportsToPDF(reports)}>
            <FileText className="h-4 w-4 text-rose-600" /> Export All PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold text-foreground">Key Performance Indicators</CardTitle>
          <CardDescription>Agricart FPC staff activity &amp; compliance metrics summary</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
          <div className="p-4 bg-muted/40 rounded-lg border border-border">
            <span className="text-[11px] font-medium text-muted-foreground block mb-1">Reports Processed</span>
            <span className="text-2xl sm:text-3xl font-bold text-foreground">{reports.length}</span>
          </div>
          <div className="p-4 bg-muted/40 rounded-lg border border-border">
            <span className="text-[11px] font-medium text-muted-foreground block mb-1">Farmers Visited</span>
            <span className="text-2xl sm:text-3xl font-bold text-primary">
              {reports.reduce((acc, r) => acc + (r.farmersVisited || 0), 0)}
            </span>
          </div>
          <div className="p-4 bg-muted/40 rounded-lg border border-border">
            <span className="text-[11px] font-medium text-muted-foreground block mb-1">Meetings Conducted</span>
            <span className="text-2xl sm:text-3xl font-bold text-foreground">
              {reports.reduce((acc, r) => acc + (r.meetingsConducted || 0), 0)}
            </span>
          </div>
          <div className="p-4 bg-muted/40 rounded-lg border border-border">
            <span className="text-[11px] font-medium text-muted-foreground block mb-1">Evidence Files</span>
            <span className="text-2xl sm:text-3xl font-bold text-foreground">
              {reports.reduce((acc, r) => acc + (r.attachments?.length || 0), 0)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Analytics Charts */}
      {stats && <AnalyticsCharts stats={stats} />}
    </div>
  );
}
