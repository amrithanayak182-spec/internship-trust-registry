'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileWarning, Clock, CheckCircle2, Star, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import type { EmployerReview, ScamReport } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ReportStatusBadge } from '@/components/shared/status-badges';
import { SCAM_CATEGORY_LABELS, formatDate } from '@/lib/utils';

export default function StudentDashboardOverviewPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ScamReport[]>([]);
  const [reviews, setReviews] = useState<EmployerReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<{ items: ScamReport[] }>('/reports/my'),
      api.get<{ items: EmployerReview[] }>('/reviews/my'),
    ])
      .then(([repRes, revRes]) => {
        setReports(repRes.items);
        setReviews(revRes.items);
      })
      .finally(() => setLoading(false));
  }, []);

  const submittedOrReviewCount = reports.filter(
    (r) => r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW'
  ).length;
  const verifiedCount = reports.filter((r) => r.status === 'VERIFIED_INCIDENT').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Welcome back, {user?.fullName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor the verification status of your submitted reports and manage your employer reviews.
          </p>
        </div>
        <Button asChild>
          <Link href="/report">Submit New Report</Link>
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Reports Submitted',
            value: reports.length,
            icon: FileWarning,
            color: 'text-[#2563EB]',
          },
          {
            label: 'Pending / Under Review',
            value: submittedOrReviewCount,
            icon: Clock,
            color: 'text-[#F59E0B]',
          },
          {
            label: 'Verified Incidents',
            value: verifiedCount,
            icon: CheckCircle2,
            color: 'text-[#16A34A]',
          },
          {
            label: 'Published Reviews',
            value: reviews.length,
            icon: Star,
            color: 'text-amber-500',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                  {loading ? (
                    <Skeleton className="mt-2 h-7 w-12" />
                  ) : (
                    <p className="mt-1 text-2xl font-bold text-[#0F172A]">{kpi.value}</p>
                  )}
                </div>
                <Icon className={`h-6 w-6 ${kpi.color}`} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent Reports */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent Report Activity</CardTitle>
          <Link
            href="/dashboard/reports"
            className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
          >
            Manage all reports <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-36 w-full" />
          ) : reports.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              You haven’t submitted any scam reports yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400">
                        {r.referenceCode}
                      </span>
                      <ReportStatusBadge status={r.status} />
                    </div>
                    <p className="font-semibold text-sm text-[#0F172A] mt-1">{r.title}</p>
                    <p className="text-xs text-slate-500">
                      {r.employer?.name} • {SCAM_CATEGORY_LABELS[r.scamCategory]} • Submitted{' '}
                      {formatDate(r.createdAt)}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/dashboard/reports">Track Status</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
