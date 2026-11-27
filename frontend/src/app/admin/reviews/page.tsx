'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, EyeOff, MessageSquareWarning } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import type { EmployerReview, ReviewModerationStatus } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';

export default function AdminReviewsPage() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReviewModerationStatus>('ALL');
  const [reviews, setReviews] = useState<EmployerReview[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== 'ALL' ? `?status=${statusFilter}` : '';
      const res = await api.get<{ items: EmployerReview[] }>(`/admin/reviews${qs}`);
      setReviews(res.items);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleModerate = async (
    review: EmployerReview,
    moderationStatus: ReviewModerationStatus
  ) => {
    try {
      await api.patch(`/admin/reviews/${review.id}/moderate`, {
        moderationStatus,
        moderationNote: `Status changed to ${moderationStatus} by moderator`,
      });
      toast({
        title: `Review ${moderationStatus.toLowerCase()}`,
        description: `Employer trust score recalculated.`,
        variant: 'success',
      });
      await loadReviews();
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof ApiError ? err.message : 'Unable to moderate review.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Student Review Moderation</h1>
          <p className="text-sm text-slate-600 mt-1">
            Approve factual internship reviews or hide spam/abusive content.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ReviewModerationStatus)}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          aria-label="Filter reviews by status"
        >
          <option value="ALL">All Reviews</option>
          <option value="APPROVED">Approved</option>
          <option value="PENDING">Pending</option>
          <option value="HIDDEN">Hidden</option>
        </select>
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="No reviews match this filter"
          description="Try viewing all moderation statuses."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <Card key={rev.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/employers/${rev.employer?.slug}`}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      {rev.employer?.name}
                    </Link>
                    <h2 className="font-bold text-[#0F172A]">{rev.title}</h2>
                    <p className="text-xs text-slate-500">
                      Author: {rev.author?.fullName} ({rev.author?.email}) • {rev.roleTitle} •{' '}
                      {formatDate(rev.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        rev.moderationStatus === 'APPROVED'
                          ? 'success'
                          : rev.moderationStatus === 'HIDDEN'
                          ? 'danger'
                          : 'warning'
                      }
                    >
                      {rev.moderationStatus}
                    </Badge>
                    <Badge variant="outline">{rev.rating}/5 ★</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                    <strong className="text-[#0F172A] block mb-1">Pros</strong>
                    {rev.pros}
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                    <strong className="text-[#0F172A] block mb-1">Cons</strong>
                    {rev.cons}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  {rev.moderationStatus !== 'APPROVED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleModerate(rev, 'APPROVED')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                      Approve
                    </Button>
                  )}
                  {rev.moderationStatus !== 'HIDDEN' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-[#DC2626] hover:bg-red-50 hover:text-[#DC2626]"
                      onClick={() => handleModerate(rev, 'HIDDEN')}
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      Hide Review
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
