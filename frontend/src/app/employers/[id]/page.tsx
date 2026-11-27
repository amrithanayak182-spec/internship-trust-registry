'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Globe,
  Building2,
  MapPin,
  Users,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Star,
  AlertTriangle,
  FileWarning,
  Info,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/components/ui/toast';
import type { Employer, EmployerReview, ScamReport } from '@/lib/types';
import { SCAM_CATEGORY_LABELS, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ReportStatusBadge, VerificationBadge } from '@/components/shared/status-badges';
import { TrustScorePill } from '@/components/shared/trust-score-badge';

interface EmployerDetailResponse {
  employer: Employer & {
    reviews: EmployerReview[];
  };
  verifiedIncidents: ScamReport[];
  pendingAllegations: ScamReport[];
  verifiedCategoryBreakdown: Array<{ category: keyof typeof SCAM_CATEGORY_LABELS; count: number }>;
}

const reviewSchema = z.object({
  roleTitle: z.string().min(2, 'Role title is required'),
  internshipType: z.enum(['PAID', 'STIPEND', 'UNPAID', 'REMOTE', 'HYBRID', 'ONSITE']),
  rating: z.coerce.number().int().min(1).max(5),
  stipendFairness: z.coerce.number().int().min(1).max(5),
  mentorshipQuality: z.coerce.number().int().min(1).max(5),
  transparencyRating: z.coerce.number().int().min(1).max(5),
  title: z.string().min(4, 'Headline is required'),
  pros: z.string().min(10, 'Share pros (at least 10 characters)'),
  cons: z.string().min(10, 'Share cons (at least 10 characters)'),
  wouldRecommend: z.boolean(),
});

type ReviewValues = z.infer<typeof reviewSchema>;

export default function EmployerDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [data, setData] = useState<EmployerDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadEmployer = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<EmployerDetailResponse>(`/employers/${params.id}`);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadEmployer();
  }, [loadEmployer]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      internshipType: 'PAID',
      rating: 5,
      stipendFairness: 5,
      mentorshipQuality: 5,
      transparencyRating: 5,
      wouldRecommend: true,
    },
  });

  const onSubmitReview = async (values: ReviewValues) => {
    if (!data) return;
    setSubmittingReview(true);
    try {
      await api.post(`/reviews/employers/${data.employer.id}`, values);
      toast({
        title: 'Review published',
        description: 'Your internship review has been saved and trust score updated.',
        variant: 'success',
      });
      reset();
      setReviewModalOpen(false);
      await loadEmployer();
    } catch (err) {
      toast({
        title: 'Unable to submit review',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <Skeleton className="h-44 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 lg:col-span-2 w-full" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={Building2}
          title="Employer profile not found"
          description="The requested employer record does not exist or may have been removed."
          action={
            <Button asChild>
              <Link href="/employers">Back to Registry</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const { employer, verifiedIncidents, pendingAllegations, verifiedCategoryBreakdown } = data;
  const breakdown = employer.trustBreakdown;
  const chartData = verifiedCategoryBreakdown.map((item) => ({
    name: SCAM_CATEGORY_LABELS[item.category] || item.category,
    count: item.count,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header Card */}
      <Card className="shadow-card overflow-hidden">
        <div className="bg-gradient-to-r from-[#0F172A] to-slate-800 px-6 py-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <span>Employer Trust Profile • Registry ID: {employer.slug}</span>
          <span>Last Updated: {formatDate(employer.updatedAt)}</span>
        </div>
        <CardContent className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
                {employer.name}
              </h1>
              <VerificationBadge status={employer.verificationStatus} />
            </div>
            <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
              {employer.description}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-slate-400" />
                {employer.industry}
              </span>
              {employer.headquarters && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {employer.headquarters}
                </span>
              )}
              {employer.companySize && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-slate-400" />
                  {employer.companySize} employees
                </span>
              )}
              {employer.domain && (
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Globe className="h-4 w-4 text-[#2563EB]" />
                  {employer.domain}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <TrustScorePill score={employer.trustScore} size="lg" />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!user) {
                    router.push('/login');
                    return;
                  }
                  setReviewModalOpen(true);
                }}
              >
                <Star className="h-4 w-4" />
                Write Review
              </Button>
              <Button variant="destructive" size="sm" asChild>
                <Link href={`/report?employerId=${employer.id}`}>
                  <FileWarning className="h-4 w-4" />
                  Report Scam
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Grid: Trust Breakdown + Tabs */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: Transparent Trust Score Breakdown */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                Transparent Trust Breakdown
              </CardTitle>
              <CardDescription>
                Exact calculation from verified records only.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {breakdown ? (
                <>
                  <div className="space-y-2.5">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Baseline Registry Score</span>
                      <span className="font-semibold text-[#0F172A]">{breakdown.baseScore}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Verification Adjustment</span>
                      <span
                        className={`font-semibold ${
                          breakdown.verificationAdjustment >= 0
                            ? 'text-[#16A34A]'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        {breakdown.verificationAdjustment >= 0
                          ? `+${breakdown.verificationAdjustment}`
                          : breakdown.verificationAdjustment}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Student Reviews ({breakdown.verifiedReviewsCount})
                      </span>
                      <span
                        className={`font-semibold ${
                          breakdown.reviewAdjustment >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                        }`}
                      >
                        {breakdown.reviewAdjustment >= 0
                          ? `+${breakdown.reviewAdjustment}`
                          : breakdown.reviewAdjustment}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Verified Incident Penalty ({breakdown.verifiedIncidentsCount})
                      </span>
                      <span className="font-semibold text-[#DC2626]">
                        -{breakdown.verifiedIncidentPenalty}
                      </span>
                    </div>
                    <div className="border-t border-slate-200 pt-2.5 flex justify-between text-base font-bold text-[#0F172A]">
                      <span>Calculated Trust Score</span>
                      <span>{breakdown.finalScore} / 100</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700 leading-relaxed space-y-2">
                    <p className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                      <Info className="h-4 w-4 text-[#2563EB]" />
                      Unverified Allegation Safeguard
                    </p>
                    <p>{breakdown.methodologyNote}</p>
                    <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                      <div className="rounded bg-white px-2 py-1 border border-blue-100">
                        Unverified Allegations:{' '}
                        <strong>{employer.unverifiedReportsCount}</strong> (0 penalty)
                      </div>
                      <div className="rounded bg-white px-2 py-1 border border-blue-100">
                        Under Review: <strong>{employer.underReviewReportsCount}</strong> (0
                        penalty)
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-slate-500">Breakdown unavailable.</p>
              )}

              {employer.verificationNotes && (
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-xs text-slate-600">
                  <strong className="text-[#0F172A] block mb-1">Moderator Registry Note:</strong>
                  {employer.verificationNotes}
                </div>
              )}
            </CardContent>
          </Card>

          {chartData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Verified Incidents by Type</CardTitle>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                    <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#DC2626" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Tabs for Incidents/Allegations & Reviews */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="reports">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="reports">
                Incidents & Allegations ({verifiedIncidents.length + pendingAllegations.length})
              </TabsTrigger>
              <TabsTrigger value="reviews">
                Student Reviews ({employer.reviews.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="reports" className="space-y-6">
              {/* Verified Incidents */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                    <ShieldAlert className="h-5 w-5 text-[#DC2626]" />
                    Moderator-Verified Incidents ({verifiedIncidents.length})
                  </h2>
                </div>

                {verifiedIncidents.length === 0 ? (
                  <Card className="border-emerald-200 bg-emerald-50/40">
                    <CardContent className="p-4 flex items-center gap-3 text-sm text-emerald-900">
                      <CheckCircle2 className="h-5 w-5 text-[#16A34A] shrink-0" />
                      No moderator-verified scam incidents have been confirmed for this employer.
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {verifiedIncidents.map((report) => (
                      <Card key={report.id} className="border-red-200">
                        <CardContent className="p-5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <ReportStatusBadge status={report.status} />
                              <Badge variant="outline">
                                {SCAM_CATEGORY_LABELS[report.scamCategory]}
                              </Badge>
                            </div>
                            <span className="text-xs font-mono text-slate-400">
                              {report.referenceCode} • {formatDate(report.incidentDate)}
                            </span>
                          </div>
                          <h3 className="font-bold text-[#0F172A]">{report.title}</h3>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {report.description}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {report.redFlags.map((flag) => (
                              <span
                                key={flag}
                                className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-medium text-[#DC2626] border border-red-100"
                              >
                                {flag}
                              </span>
                            ))}
                          </div>
                          {report.moderatorNotes && (
                            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200">
                              <strong className="text-[#0F172A]">Verification Note:</strong>{' '}
                              {report.moderatorNotes}
                            </div>
                          )}
                          <div className="flex flex-wrap justify-between gap-2 pt-1 text-xs text-slate-500">
                            <span>Reporter: {report.reporterLabel}</span>
                            <span>
                              Platform: {report.platformFound} • Evidence files:{' '}
                              {report.evidenceCount ?? 0}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {/* Unverified / Under Review Allegations (Strictly Separated) */}
              <div className="space-y-3 pt-2">
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950 leading-relaxed">
                    <strong>Unverified Allegations Notice:</strong> The reports listed below have
                    been submitted by users and are either awaiting review or actively under
                    investigation. They are <strong>not established facts</strong> and do not penalize
                    this employer’s trust score.
                  </div>
                </div>

                <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2 pt-1">
                  <Clock className="h-5 w-5 text-[#F59E0B]" />
                  Unverified Allegations & Under Review ({pendingAllegations.length})
                </h2>

                {pendingAllegations.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No unverified or pending allegations on file.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pendingAllegations.map((report) => (
                      <Card key={report.id} className="border-slate-200 bg-slate-50/50">
                        <CardContent className="p-5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <ReportStatusBadge status={report.status} />
                              <Badge variant="neutral">
                                {SCAM_CATEGORY_LABELS[report.scamCategory]}
                              </Badge>
                            </div>
                            <span className="text-xs font-mono text-slate-400">
                              {report.referenceCode} • Submitted {formatDate(report.createdAt)}
                            </span>
                          </div>
                          <h3 className="font-semibold text-[#0F172A]">{report.title}</h3>
                          <p className="text-sm text-slate-600">{report.description}</p>
                          <div className="text-xs text-slate-500 flex flex-wrap justify-between gap-2 pt-1">
                            <span>Role: {report.roleOffered} • Platform: {report.platformFound}</span>
                            <span>{report.reporterLabel}</span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Student Reviews Tab */}
            <TabsContent value="reviews" className="space-y-4">
              {employer.reviews.length === 0 ? (
                <EmptyState
                  icon={Star}
                  title="No internship reviews yet"
                  description="Completed an internship or interview here? Share a factual review to help fellow students."
                  action={
                    <Button
                      onClick={() =>
                        user ? setReviewModalOpen(true) : router.push('/login')
                      }
                    >
                      Write the First Review
                    </Button>
                  }
                />
              ) : (
                employer.reviews.map((rev) => (
                  <Card key={rev.id}>
                    <CardContent className="p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-[#0F172A]">{rev.title}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {rev.roleTitle} • {rev.internshipType} •{' '}
                            {rev.author?.fullName || 'Student'}{' '}
                            {rev.author?.university ? `(${rev.author.university})` : ''} •{' '}
                            {formatDate(rev.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={rev.wouldRecommend ? 'success' : 'warning'}>
                            {rev.wouldRecommend ? (
                              <ThumbsUp className="h-3 w-3" />
                            ) : (
                              <ThumbsDown className="h-3 w-3" />
                            )}
                            {rev.wouldRecommend ? 'Recommends' : 'Does Not Recommend'}
                          </Badge>
                          <div className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 border border-amber-200">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            {rev.rating}/5
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
                        <div className="rounded-lg bg-emerald-50/50 p-3 border border-emerald-100">
                          <span className="block text-xs font-semibold text-[#16A34A] mb-1">
                            Pros
                          </span>
                          <p className="text-slate-700 text-xs leading-relaxed">{rev.pros}</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                          <span className="block text-xs font-semibold text-slate-600 mb-1">
                            Cons / Risks
                          </span>
                          <p className="text-slate-700 text-xs leading-relaxed">{rev.cons}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs text-slate-500 pt-1">
                        <span>Stipend Fairness: {rev.stipendFairness}/5</span>
                        <span>Mentorship: {rev.mentorshipQuality}/5</span>
                        <span>Process Transparency: {rev.transparencyRating}/5</span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Write Review Modal */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Review {employer.name}</DialogTitle>
            <DialogDescription>
              Share your genuine internship or recruitment experience. One review per student per employer.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmitReview)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rev-role">Role Title *</Label>
                <Input
                  id="rev-role"
                  placeholder="Software Engineer Intern"
                  {...register('roleTitle')}
                />
                {errors.roleTitle && (
                  <p className="text-xs text-[#DC2626]">{errors.roleTitle.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rev-type">Internship Type *</Label>
                <select
                  id="rev-type"
                  {...register('internshipType')}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="PAID">Paid</option>
                  <option value="STIPEND">Stipend</option>
                  <option value="UNPAID">Unpaid</option>
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="ONSITE">Onsite</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { name: 'rating' as const, label: 'Overall (1-5)' },
                { name: 'stipendFairness' as const, label: 'Stipend (1-5)' },
                { name: 'mentorshipQuality' as const, label: 'Mentorship (1-5)' },
                { name: 'transparencyRating' as const, label: 'Transparency (1-5)' },
              ].map((field) => (
                <div key={field.name} className="space-y-1">
                  <Label className="text-xs">{field.label}</Label>
                  <Input type="number" min={1} max={5} {...register(field.name)} />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rev-title">Headline *</Label>
              <Input
                id="rev-title"
                placeholder="Summarize your experience in one sentence"
                {...register('title')}
              />
              {errors.title && (
                <p className="text-xs text-[#DC2626]">{errors.title.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rev-pros">Pros *</Label>
              <Textarea
                id="rev-pros"
                placeholder="What worked well? Compensation, clarity, mentorship..."
                {...register('pros')}
              />
              {errors.pros && (
                <p className="text-xs text-[#DC2626]">{errors.pros.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rev-cons">Cons / Red Flags *</Label>
              <Textarea
                id="rev-cons"
                placeholder="Any drawbacks, delays, or discrepancies?"
                {...register('cons')}
              />
              {errors.cons && (
                <p className="text-xs text-[#DC2626]">{errors.cons.message}</p>
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[#0F172A]">
              <input
                type="checkbox"
                {...register('wouldRecommend')}
                className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
              />
              I would recommend this employer to other students
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReviewModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : 'Publish Review'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
