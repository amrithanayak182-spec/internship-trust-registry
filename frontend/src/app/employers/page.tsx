'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, Building2, Plus, RotateCcw } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import type { Employer, PaginationMeta } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { EmployerCard } from '@/components/shared/employer-card';
import { AddEmployerModal } from '@/components/shared/add-employer-modal';

interface EmployersResponse {
  items: Employer[];
  pagination: PaginationMeta;
  facets: {
    industries: string[];
  };
}

function EmployersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [industry, setIndustry] = useState(searchParams.get('industry') || 'ALL');
  const [verificationStatus, setVerificationStatus] = useState(
    searchParams.get('verificationStatus') || 'ALL'
  );
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'trust_desc');
  const [hasVerifiedIncidents, setHasVerifiedIncidents] = useState(
    searchParams.get('hasVerifiedIncidents') === 'true'
  );
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [data, setData] = useState<EmployersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const fetchEmployers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (industry !== 'ALL') params.set('industry', industry);
      if (verificationStatus !== 'ALL') params.set('verificationStatus', verificationStatus);
      if (sortBy) params.set('sortBy', sortBy);
      if (hasVerifiedIncidents) params.set('hasVerifiedIncidents', 'true');
      params.set('page', String(page));
      params.set('limit', '9');

      const res = await api.get<EmployersResponse>(`/employers?${params.toString()}`);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [q, industry, verificationStatus, sortBy, hasVerifiedIncidents, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchEmployers();
    }, 150);
    return () => clearTimeout(t);
  }, [fetchEmployers]);

  const resetFilters = () => {
    setQ('');
    setIndustry('ALL');
    setVerificationStatus('ALL');
    setSortBy('trust_desc');
    setHasVerifiedIncidents(false);
    setPage(1);
    router.replace('/employers');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Employer Trust Registry
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search organizations, inspect transparent trust scores, and verify legitimacy before applying.
          </p>
        </div>

        <Button
          onClick={() => {
            if (!user) {
              router.push('/login');
              return;
            }
            setAddModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Register New Employer
        </Button>
      </div>

      {/* Filters Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-soft space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search company name, domain, or city..."
              className="pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={verificationStatus}
              onChange={(e) => {
                setVerificationStatus(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              aria-label="Filter by verification status"
            >
              <option value="ALL">All Verification Statuses</option>
              <option value="VERIFIED_EMPLOYER">Verified Employer</option>
              <option value="PENDING_VERIFICATION">Pending Verification</option>
              <option value="UNVERIFIED">Unverified</option>
              <option value="CAUTION_ADVISORY">Caution Advisory</option>
              <option value="HIGH_RISK_WARNING">High-Risk Warning</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={industry}
              onChange={(e) => {
                setIndustry(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              aria-label="Filter by industry"
            >
              <option value="ALL">All Industries</option>
              {(data?.facets.industries || []).map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              aria-label="Sort employers"
            >
              <option value="trust_desc">Highest Trust Score</option>
              <option value="trust_asc">Lowest Trust Score</option>
              <option value="reviews_desc">Most Reviewed</option>
              <option value="incidents_desc">Most Verified Incidents</option>
              <option value="newest">Recently Added</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={hasVerifiedIncidents}
              onChange={(e) => {
                setHasVerifiedIncidents(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
            />
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            Show only employers with moderator-verified scam incidents
          </label>

          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No matching employers found"
          description="Try broadening your search keywords or resetting filters. If the employer isn't listed yet, you can add it to the registry."
          action={
            <div className="flex gap-2">
              <Button variant="outline" onClick={resetFilters}>
                Clear Filters
              </Button>
              <Button
                onClick={() => (user ? setAddModalOpen(true) : router.push('/login'))}
              >
                Add Employer
              </Button>
            </div>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((emp) => (
              <EmployerCard key={emp.id} employer={emp} />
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

      <AddEmployerModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        onCreated={() => fetchEmployers()}
      />
    </div>
  );
}

export default function EmployersPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <EmployersContent />
    </Suspense>
  );
}
