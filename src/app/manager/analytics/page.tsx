'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Users, CheckCircle2 } from 'lucide-react';
import { DashboardStats, DailyReport } from '@/types';
import { AnalyticsCharts } from '@/components/dashboard/AnalyticsCharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export default function ManagerAnalyticsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reports, setReports] = useState<DailyReport[]>([]);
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
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2 tracking-tight">
          <TrendingUp className="h-5 w-5 text-primary shrink-0" /> Department Performance Analytics
        </h1>
        <p className="text-xs text-muted-foreground font-medium mt-0.5">
          Reporting compliance rates, stakeholder visits, and submission volume for your assigned team.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold text-foreground">Department Overview Metrics</CardTitle>
          <CardDescription>Cumulative field achievements recorded by department staff</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center tabular-nums">
          <div className="p-4 bg-muted/40 rounded-xl border border-border">
            <span className="text-[11px] font-bold text-muted-foreground uppercase block mb-1">Reports Logged</span>
            <span className="text-2xl sm:text-3xl font-bold text-foreground">{reports.length}</span>
          </div>
          <div className="p-4 bg-primary/5 rounded-xl border border-primary/15">
            <span className="text-[11px] font-bold text-muted-foreground uppercase block mb-1">Farmers Visited</span>
            <span className="text-2xl sm:text-3xl font-bold text-primary">
              {reports.reduce((acc, r) => acc + (r.farmersVisited || 0), 0)}
            </span>
          </div>
          <div className="p-4 bg-muted/40 rounded-xl border border-border">
            <span className="text-[11px] font-bold text-muted-foreground uppercase block mb-1">Group Meetings</span>
            <span className="text-2xl sm:text-3xl font-bold text-foreground">
              {reports.reduce((acc, r) => acc + (r.meetingsConducted || 0), 0)}
            </span>
          </div>
          <div className="p-4 bg-muted/40 rounded-xl border border-border">
            <span className="text-[11px] font-bold text-muted-foreground uppercase block mb-1">Evidence Files</span>
            <span className="text-2xl sm:text-3xl font-bold text-foreground">
              {reports.reduce((acc, r) => acc + (r.attachments?.length || 0), 0)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Scoped Charts */}
      {stats && <AnalyticsCharts stats={stats} />}
    </div>
  );
}
