'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, Search, FileWarning } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '@/lib/api';
import type { PaginationMeta, ScamCategory, ScamReport } from '@/lib/types';
import { SCAM_CATEGORY_LABELS, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { ReportStatusBadge, VerificationBadge } from '@/components/shared/status-badges';

interface WarningsResponse {
  items: ScamReport[];
  pagination: PaginationMeta;
  categoryStats: Array<{ category: ScamCategory; count: number }>;
}

export default function WarningsPage() {
  const [q, setQ] = useState('');
  const [scamCategory, setScamCategory] = useState('ALL');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<WarningsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadWarnings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (scamCategory !== 'ALL') params.set('scamCategory', scamCategory);
      params.set('page', String(page));
      params.set('limit', '8');
      const res = await api.get<WarningsResponse>(
        `/reports/public-warnings?${params.toString()}`
      );
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [q, scamCategory, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadWarnings();
    }, 150);
    return () => clearTimeout(t);
  }, [loadWarnings]);

  const chartData = (data?.categoryStats || []).map((c) => ({
    name: SCAM_CATEGORY_LABELS[c.category] || c.category,
    count: c.count,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-[#DC2626] border border-red-200 mb-2">
            <ShieldAlert className="h-3.5 w-3.5" />
            Moderator-Confirmed Advisories Only
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Verified Internship Scam Warnings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Only incidents verified with supporting evidence by our Trust & Safety moderators appear on this public advisory feed.
          </p>
        </div>

        <Button variant="destructive" asChild>
          <Link href="/report">
            <FileWarning className="h-4 w-4" />
            Report Suspected Scam
          </Link>
        </Button>
      </div>

      {/* Category Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Verified Scam Incidents by Category</CardTitle>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Search & Category Filter */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-soft grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search by employer, role, reference code (RPT-...), or keyword..."
            className="pl-9"
          />
        </div>
        <select
          value={scamCategory}
          onChange={(e) => {
            setScamCategory(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          aria-label="Filter warnings by category"
        >
          <option value="ALL">All Scam Categories</option>
          {Object.entries(SCAM_CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Warnings Feed */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No verified scam alerts match your filters"
          description="Try clearing the search query or selecting all scam categories."
        />
      ) : (
        <>
          <div className="space-y-4">
            {data.items.map((item) => (
              <Card key={item.id} className="border-red-200/80">
                <CardContent className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ReportStatusBadge status={item.status} />
                      <Badge variant="outline">
                        {SCAM_CATEGORY_LABELS[item.scamCategory]}
                      </Badge>
                      <Badge variant="neutral">Severity {item.severityScore}/4</Badge>
                    </div>
                    <span className="text-xs font-mono text-slate-400">
                      {item.referenceCode} • Verified {formatDate(item.reviewedAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-bold text-[#0F172A]">{item.title}</h2>
                  </div>

                  {item.employer && (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-slate-500">Employer:</span>
                      <Link
                        href={`/employers/${item.employer.slug}`}
                        className="font-semibold text-[#2563EB] hover:underline"
                      >
                        {item.employer.name}
                      </Link>
                      {item.employer.verificationStatus && (
                        <VerificationBadge status={item.employer.verificationStatus} />
                      )}
                    </div>
                  )}

                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>

                  {item.redFlags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.redFlags.map((flag) => (
                        <span
                          key={flag}
                          className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-medium text-[#DC2626] border border-red-100"
                        >
                          {flag}
                        </span>
                      ))}
                    </div>
                  )}

                  {item.moderatorNotes && (
                    <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200">
                      <strong className="text-[#0F172A]">Moderator Findings:</strong>{' '}
                      {item.moderatorNotes}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
