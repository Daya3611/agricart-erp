'use client';

import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { DashboardStats } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

interface AnalyticsChartsProps {
  stats: DashboardStats;
}

export function AnalyticsCharts({ stats }: AnalyticsChartsProps) {
  const pieData = [
    { name: 'Submitted / Approved', value: stats.reportsSubmittedToday, color: '#228B4E' },
    { name: 'Awaiting Review', value: stats.awaitingApprovalCount, color: '#2B7FFF' },
    { name: 'Correction Requested', value: stats.correctionRequestedCount, color: '#DC5252' },
    { name: 'Missing / Overdue', value: stats.missingReportsToday, color: '#D99A28' },
  ].filter((d) => d.value > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Weekly Submission Trend Area Chart */}
      <Card className="lg:col-span-2 rounded-xl border-border">
        <CardHeader>
          <CardTitle className="text-sm sm:text-base font-bold text-foreground flex items-center justify-between gap-2 flex-wrap">
            <span>Weekly Reporting Submission Trend</span>
            <span className="text-[11px] font-semibold text-primary bg-primary-light px-2 py-0.5 rounded-md border border-[#CDE7D4] dark:border-[#1F3D2A]">
              Live Analytics
            </span>
          </CardTitle>
          <CardDescription>Comparison between expected daily reports and actual staff submissions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-56 sm:h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.weeklyTrends} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border opacity-60" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--popover)', color: 'var(--popover-foreground)', borderRadius: '10px', borderColor: 'var(--border)', fontSize: '12px' }}
                  itemStyle={{ fontSize: '12px', fontWeight: 600 }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="submitted" name="Submitted Reports" stroke="#228B4E" strokeWidth={2} fill="#228B4E" fillOpacity={0.12} />
                <Area type="monotone" dataKey="missing" name="Missing Reports" stroke="#D99A28" strokeWidth={2} strokeDasharray="4 4" fill="#D99A28" fillOpacity={0.08} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Status Breakdown Pie Chart */}
      <Card className="rounded-xl border-border">
        <CardHeader>
          <CardTitle className="text-sm sm:text-base font-bold text-foreground">Today&apos;s Report Status Breakdown</CardTitle>
          <CardDescription>Real-time submission state distribution</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center">
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={3} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'var(--popover)', color: 'var(--popover-foreground)', borderRadius: '10px', borderColor: 'var(--border)', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="w-full space-y-1.5 mt-2 tabular-nums">
            {pieData.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-xs shrink-0" style={{ backgroundColor: item.color }} />
                  <span>{item.name}</span>
                </div>
                <span className="font-bold text-foreground">{item.value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Department Completion Bar Chart */}
      <Card className="lg:col-span-3 rounded-xl border-border">
        <CardHeader>
          <CardTitle className="text-sm sm:text-base font-bold text-foreground">Department-wise Submission Completion Rates (%)</CardTitle>
          <CardDescription>Track reporting performance across organizational departments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.deptCompletionRates} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border opacity-60" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  formatter={(value: any) => [`${value}%`, 'Completion Rate']}
                  contentStyle={{ backgroundColor: 'var(--popover)', color: 'var(--popover-foreground)', borderRadius: '10px', borderColor: 'var(--border)', fontSize: '12px' }}
                />
                <Bar dataKey="rate" name="Completion Rate (%)" fill="#228B4E" radius={[6, 6, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Center Completion Bar Chart */}
      {stats.centerCompletionRates && stats.centerCompletionRates.length > 0 && (
        <Card className="lg:col-span-3 rounded-xl border-border">
          <CardHeader>
            <CardTitle className="text-sm sm:text-base font-bold text-foreground">Procurement &amp; Storage Center Completion Rates (%)</CardTitle>
            <CardDescription>Track submission rates across physical packhouses and distribution hubs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.centerCompletionRates} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border opacity-60" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    formatter={(value: any) => [`${value}%`, 'Completion Rate']}
                    contentStyle={{ backgroundColor: 'var(--popover)', color: 'var(--popover-foreground)', borderRadius: '10px', borderColor: 'var(--border)', fontSize: '12px' }}
                  />
                  <Bar dataKey="rate" name="Center Completion Rate (%)" fill="var(--chart-2)" radius={[6, 6, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Monthly Reporting Trends Bar Chart */}
      {stats.monthlyTrends && stats.monthlyTrends.length > 0 && (
        <Card className="lg:col-span-3 rounded-xl border-border">
          <CardHeader>
            <CardTitle className="text-sm sm:text-base font-bold text-foreground">Monthly Reporting Submission Trends</CardTitle>
            <CardDescription>Historic 6-month submission performance and volume</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthlyTrends} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border opacity-60" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--popover)', color: 'var(--popover-foreground)', borderRadius: '10px', borderColor: 'var(--border)', fontSize: '12px' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Bar dataKey="submitted" name="Submitted Reports" fill="#228B4E" radius={[6, 6, 0, 0]} barSize={28} />
                  <Bar dataKey="missing" name="Missing Reports" fill="var(--chart-2)" radius={[6, 6, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
