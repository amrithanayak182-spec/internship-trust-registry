'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  FileCheck2,
  Building2,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { api } from '@/lib/api';
import type { AuditLogItem, ScamCategory } from '@/lib/types';
import { SCAM_CATEGORY_LABELS, formatDate } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface AdminOverviewResponse {
  kpis: {
    totalEmployers: number;
    verifiedEmployers: number;
    cautionEmployers: number;
    highRiskEmployers: number;
    totalReports: number;
    submittedCount: number;
    underReviewCount: number;
    verifiedIncidentCount: number;
    rejectedCount: number;
    totalReviews: number;
  };
  statusDistribution: Array<{ status: string; label: string; count: number }>;
  categoryBreakdown: Array<{ category: ScamCategory; count: number }>;
  platformBreakdown: Array<{ platform: string; count: number }>;
  monthlyTrends: Array<{ month: string; total: number; verified: number; pending: number }>;
  recentAuditLogs: AuditLogItem[];
}

const PIE_COLORS = ['#2563EB', '#F59E0B', '#DC2626', '#64748B'];

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<AdminOverviewResponse>('/admin/overview')
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-red-600">Failed to load admin analytics.</p>;
  }

  const categoryData = data.categoryBreakdown.map((c) => ({
    name: SCAM_CATEGORY_LABELS[c.category] || c.category,
    count: c.count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Trust & Safety Analytics Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor incoming allegations, verification throughput, and platform scam vectors.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/reports">
            Open Moderation Queue ({data.kpis.submittedCount + data.kpis.underReviewCount})
          </Link>
        </Button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: 'Pending Triage (Submitted + Review)',
            value: data.kpis.submittedCount + data.kpis.underReviewCount,
            icon: Clock,
            color: 'text-[#F59E0B]',
          },
          {
            label: 'Verified Scam Incidents',
            value: data.kpis.verifiedIncidentCount,
            icon: ShieldAlert,
            color: 'text-[#DC2626]',
          },
          {
            label: 'Verified Employers',
            value: `${data.kpis.verifiedEmployers} / ${data.kpis.totalEmployers}`,
            icon: ShieldCheck,
            color: 'text-[#16A34A]',
          },
          {
            label: 'Total Reports Processed',
            value: data.kpis.totalReports,
            icon: FileCheck2,
            color: 'text-[#2563EB]',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                  <p className="mt-1 text-2xl font-bold text-[#0F172A]">{kpi.value}</p>
                </div>
                <Icon className={`h-6 w-6 ${kpi.color}`} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Report Verification Funnel</CardTitle>
            <CardDescription>
              Strict separation of unverified allegations vs. confirmed incidents
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.statusDistribution}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {data.statusDistribution.map((entry, idx) => (
                    <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Reports by Scam Category</CardTitle>
            <CardDescription>All submitted reports grouped by reported threat</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ left: 20, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Report Volume & Verifications</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Reports"
                  stroke="#2563EB"
                  fill="#DBEAFE"
                />
                <Area
                  type="monotone"
                  dataKey="verified"
                  name="Verified Incidents"
                  stroke="#DC2626"
                  fill="#FEE2E2"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Recruitment Platforms Flagged</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.platformBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="platform" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F172A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Audit Logs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#2563EB]" />
            Recent Moderation Audit Trail
          </CardTitle>
          <Link
            href="/admin/audit-logs"
            className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
          >
            View full log <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100">
            {data.recentAuditLogs.map((log) => (
              <div
                key={log.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#0F172A]">{log.summary}</span>
                  <p className="text-slate-500 mt-0.5">
                    Action: {log.actionType} • Actor: {log.actor?.fullName || 'System'}
                  </p>
                </div>
                <span className="text-slate-400 shrink-0">{formatDate(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
