import React from 'react';
import Link from 'next/link';
import { Building2, MapPin, Star, AlertTriangle, ShieldAlert, Clock } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { VerificationBadge } from '@/components/shared/status-badges';
import { TrustScorePill } from '@/components/shared/trust-score-badge';
import type { Employer } from '@/lib/types';

export function EmployerCard({ employer }: { employer: Employer }) {
  return (
    <Card className="flex flex-col justify-between transition-all hover:shadow-card hover:border-blue-200">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/employers/${employer.slug}`}
              className="block truncate text-base font-bold text-[#0F172A] hover:text-[#2563EB] transition-colors"
            >
              {employer.name}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                {employer.industry}
              </span>
              {employer.headquarters && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {employer.headquarters}
                </span>
              )}
            </div>
          </div>
          <TrustScorePill score={employer.trustScore} size="sm" />
        </div>
        <div className="pt-2">
          <VerificationBadge status={employer.verificationStatus} />
        </div>
      </CardHeader>

      <CardContent className="pb-4 space-y-3">
        <p className="line-clamp-2 text-sm text-slate-600 leading-relaxed">
          {employer.description}
        </p>

        <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center border border-slate-100">
          <div>
            <div className="flex items-center justify-center gap-1 text-xs font-semibold text-[#0F172A]">
              <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
              {employer.verifiedReviewsCount > 0 ? employer.averageRating.toFixed(1) : '—'}
            </div>
            <span className="text-[11px] text-slate-500">
              {employer.verifiedReviewsCount} reviews
            </span>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-xs font-semibold text-[#DC2626]">
              <ShieldAlert className="h-3.5 w-3.5" />
              {employer.verifiedIncidentsCount}
            </div>
            <span className="text-[11px] text-slate-500">Verified scams</span>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-xs font-semibold text-amber-700">
              <Clock className="h-3.5 w-3.5" />
              {employer.unverifiedReportsCount + employer.underReviewReportsCount}
            </div>
            <span className="text-[11px] text-slate-500">Unverified/Review</span>
          </div>
        </div>

        {(employer.unverifiedReportsCount > 0 || employer.underReviewReportsCount > 0) &&
          employer.verifiedIncidentsCount === 0 && (
            <div className="flex items-center gap-1.5 rounded-md bg-blue-50/70 px-2.5 py-1.5 text-[11px] text-slate-600">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
              <span>Pending reports are unverified and do not lower trust score.</span>
            </div>
          )}
      </CardContent>

      <CardFooter className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
        <span className="text-slate-400 truncate max-w-[140px]">
          {employer.domain || 'No verified domain'}
        </span>
        <Link
          href={`/employers/${employer.slug}`}
          className="font-semibold text-[#2563EB] hover:underline"
        >
          View Trust Profile →
        </Link>
      </CardFooter>
    </Card>
  );
}
