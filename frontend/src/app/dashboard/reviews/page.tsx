'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Star, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/components/ui/toast';
import type { EmployerReview } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function StudentReviewsPage() {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const [reviews, setReviews] = useState<EmployerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<EmployerReview | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items: EmployerReview[] }>('/reviews/my');
      setReviews(res.items);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/reviews/${deleteTarget.id}`);
      toast({
        title: 'Review deleted',
        description: 'The employer’s trust score has been recalculated.',
        variant: 'success',
      });
      setDeleteTarget(null);
      await Promise.all([loadReviews(), refreshUser()]);
    } catch (err) {
      toast({
        title: 'Failed to delete review',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">My Employer Reviews</h1>
        <p className="text-sm text-slate-600 mt-1">
          Reviews you have shared about internship compensation, mentorship, and hiring transparency.
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews written yet"
          description="Explore employers in the registry to share an internship review."
          action={
            <Button asChild>
              <Link href="/employers">Browse Employers</Link>
            </Button>
          }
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
                    <h2 className="font-bold text-[#0F172A] mt-0.5">{rev.title}</h2>
                    <p className="text-xs text-slate-500">
                      {rev.roleTitle} • {rev.internshipType} • {formatDate(rev.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={rev.moderationStatus === 'APPROVED' ? 'success' : 'warning'}>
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

                <div className="flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#DC2626] hover:bg-red-50 hover:text-[#DC2626]"
                    onClick={() => setDeleteTarget(rev)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Review
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Review?"
        description={`Delete your review for ${deleteTarget?.employer?.name}?`}
        confirmLabel="Delete"
        variant="destructive"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
