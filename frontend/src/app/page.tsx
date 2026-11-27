'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  FileWarning,
  Scale,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Building2,
  Clock,
  Star,
  FileSearch,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { VerificationBadge } from '@/components/shared/status-badges';
import { TrustScorePill } from '@/components/shared/trust-score-badge';
import { SCAM_CATEGORY_LABELS, formatDate } from '@/lib/utils';
import type { ScamCategory, VerificationStatus } from '@/lib/types';

interface PublicStatsResponse {
  metrics: {
    totalEmployers: number;
    verifiedEmployers: number;
    warningEmployers: number;
    verifiedIncidents: number;
    reportsUnderReview: number;
    totalApprovedReviews: number;
  };
  featuredVerifiedEmployers: Array<{
    id: string;
    name: string;
    slug: string;
    industry: string;
    headquarters: string | null;
    verificationStatus: VerificationStatus;
    trustScore: number;
    averageRating: number;
    verifiedReviewsCount: number;
    verifiedIncidentsCount: number;
  }>;
  recentVerifiedWarnings: Array<{
    id: string;
    referenceCode: string;
    scamCategory: ScamCategory;
    title: string;
    roleOffered: string;
    platformFound: string;
    severityScore: number;
    reviewedAt: string | null;
    moderatorNotes: string | null;
    employer: {
      id: string;
      name: string;
      slug: string;
      verificationStatus: VerificationStatus;
      trustScore: number;
    };
  }>;
}

export default function HomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState<PublicStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<PublicStatsResponse>('/stats/public')
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/employers?q=${encodeURIComponent(q)}` : '/employers');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0F172A] via-slate-900 to-[#1E3A8A] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-medium text-blue-200">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
              Evidence-Based Student Safety & Employer Registry
            </div>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
              Verify Internship Employers Before You Apply or Pay a Dime.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
              Explore verified employer profiles, read real intern reviews, and inspect
              moderator-verified scam advisories. Unverified allegations are strictly
              separated from confirmed incidents for fair, transparent trust scoring.
            </p>

            {/* Search bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col sm:flex-row gap-3 rounded-2xl bg-white/10 p-2 backdrop-blur-md border border-white/15"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search company name, domain (e.g. cloudscalesystems.io), or industry..."
                  className="h-12 border-0 bg-white pl-11 text-[#0F172A] placeholder:text-slate-400 shadow-none"
                />
              </div>
              <Button type="submit" size="lg" className="h-12 px-7">
                Check Employer
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
              <Button
                variant="outline"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                asChild
              >
                <Link href="/report">
                  <FileWarning className="h-4 w-4" />
                  Report a Suspected Scam
                </Link>
              </Button>
              <Link
                href="/warnings"
                className="inline-flex items-center gap-1.5 font-medium text-blue-200 hover:text-white transition-colors"
              >
                Browse Verified Scam Alerts <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Metrics Bar */}
      <section className="mx-auto max-w-7xl px-4 -mt-8 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            {
              label: 'Registered Employers',
              value: stats?.metrics.totalEmployers,
              icon: Building2,
              color: 'text-[#2563EB]',
            },
            {
              label: 'Verified Employers',
              value: stats?.metrics.verifiedEmployers,
              icon: ShieldCheck,
              color: 'text-[#16A34A]',
            },
            {
              label: 'Verified Scam Incidents',
              value: stats?.metrics.verifiedIncidents,
              icon: ShieldAlert,
              color: 'text-[#DC2626]',
            },
            {
              label: 'Reports Under Review',
              value: stats?.metrics.reportsUnderReview,
              icon: Clock,
              color: 'text-[#F59E0B]',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label} className="shadow-card">
                <CardContent className="p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                    {loading ? (
                      <Skeleton className="mt-2 h-7 w-14" />
                    ) : (
                      <p className="mt-1 text-2xl font-bold text-[#0F172A]">
                        {item.value ?? 0}
                      </p>
                    )}
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <Icon className={`h-5 w-5 ${item.color}`} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Transparency Pledge */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-slate-50 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-[#2563EB] p-3 text-white shrink-0">
              <Scale className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                Our Due-Process & Fair Scoring Guarantee
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-3xl leading-relaxed">
                Submitting a report never automatically labels an employer as fraudulent. New
                submissions start as <strong className="text-[#0F172A]">Unverified Allegations</strong>{' '}
                and have <strong>zero impact</strong> on an employer’s trust score until moderators
                verify supporting evidence.
              </p>
            </div>
          </div>
          <Button variant="outline" asChild className="shrink-0">
            <Link href="/employers">Explore Trust Methodology</Link>
          </Button>
        </div>
      </section>

      {/* Featured Verified Employers & Recent Verified Warnings */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-[#0F172A]">
                Top Verified Internship Employers
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Organizations with verified domains, corporate records, and student feedback.
              </p>
            </div>
            <Link
              href="/employers?verificationStatus=VERIFIED_EMPLOYER"
              className="text-sm font-semibold text-[#2563EB] hover:underline"
            >
              View all verified employers →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-48 w-full" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {(stats?.featuredVerifiedEmployers || []).map((emp) => (
                <Card
                  key={emp.id}
                  className="flex flex-col justify-between hover:shadow-card transition-shadow"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/employers/${emp.slug}`}
                        className="font-bold text-[#0F172A] hover:text-[#2563EB] line-clamp-1"
                      >
                        {emp.name}
                      </Link>
                      <TrustScorePill score={emp.trustScore} size="sm" />
                    </div>
                    <p className="text-xs text-slate-500">{emp.industry}</p>
                    <div className="pt-1">
                      <VerificationBadge status={emp.verificationStatus} />
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs text-slate-600 flex items-center justify-between border-t border-slate-100 mt-2 pt-3">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
                      {emp.verifiedReviewsCount > 0 ? emp.averageRating.toFixed(1) : 'No ratings'}{' '}
                      ({emp.verifiedReviewsCount})
                    </span>
                    <Link
                      href={`/employers/${emp.slug}`}
                      className="font-semibold text-[#2563EB] hover:underline"
                    >
                      Details →
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Verified Scam Advisories */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-[#0F172A]">
                Recent Moderator-Verified Scam Alerts
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Confirmed incidents backed by verified receipts, chat logs, or domain checks.
              </p>
            </div>
            <Link
              href="/warnings"
              className="text-sm font-semibold text-[#DC2626] hover:underline"
            >
              View full advisory registry →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-44 w-full" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {(stats?.recentVerifiedWarnings || []).map((warn) => (
                <Card key={warn.id} className="border-red-200/80 bg-white">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-[#DC2626] border border-red-200">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {SCAM_CATEGORY_LABELS[warn.scamCategory]}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {warn.referenceCode}
                      </span>
                    </div>
                    <CardTitle className="text-base pt-2">{warn.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span>
                        Employer:{' '}
                        <Link
                          href={`/employers/${warn.employer.slug}`}
                          className="font-semibold text-[#0F172A] hover:text-[#2563EB] underline"
                        >
                          {warn.employer.name}
                        </Link>
                      </span>
                      <span>•</span>
                      <span>Platform: {warn.platformFound}</span>
                      <span>•</span>
                      <span>Verified: {formatDate(warn.reviewedAt)}</span>
                    </div>
                    {warn.moderatorNotes && (
                      <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 border border-slate-100">
                        <strong className="text-[#0F172A]">Moderator Verification:</strong>{' '}
                        {warn.moderatorNotes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* How It Works & Red Flags */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-[#2563EB]" />
                How Report Verification Works
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-600">
              <div className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-[#2563EB]">
                  1
                </span>
                <div>
                  <p className="font-semibold text-[#0F172A]">Student Submits Evidence</p>
                  <p>
                    Reports enter as <em>Unverified Allegations</em> with screenshots, offer
                    letters, or receipts attached.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">
                  2
                </span>
                <div>
                  <p className="font-semibold text-[#0F172A]">Moderator Audit & Domain Check</p>
                  <p>
                    Reviewers inspect sender domains, payment requests, and corporate filings
                    to rule out third-party impersonation.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-[#16A34A]">
                  3
                </span>
                <div>
                  <p className="font-semibold text-[#0F172A]">Transparent Trust Update</p>
                  <p>
                    Only <em>Verified Incidents</em> adjust trust scores and trigger official
                    student advisories.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[#F59E0B]" />
                Common Internship Scam Red Flags
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                'Upfront registration, training, or certificate fees',
                'Instant offer letters with no live interview',
                'Interviews conducted solely on WhatsApp or Telegram',
                'Recruiters using free @gmail.com domains',
                'Fake check deposits for remote laptop purchases',
                'Requests for passport, SSN, or crypto wallet signatures upfront',
              ].map((flag) => (
                <div
                  key={flag}
                  className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                  <span className="text-xs text-slate-700 leading-relaxed">{flag}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
