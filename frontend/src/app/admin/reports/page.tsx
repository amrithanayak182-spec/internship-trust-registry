'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  FileCheck2,
  Paperclip,
  ExternalLink,
  Gavel,
} from 'lucide-react';
import { api, ApiError, getEvidenceDownloadUrl } from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import type {
  PaginationMeta,
  ReportStatus,
  ScamCategory,
  ScamReport,
  VerificationStatus,
} from '@/lib/types';
import { SCAM_CATEGORY_LABELS, formatBytes, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ReportStatusBadge, VerificationBadge } from '@/components/shared/status-badges';

interface AdminReportsResponse {
  items: ScamReport[];
  pagination: PaginationMeta;
}

export default function AdminReportsPage() {
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'ALL' | ReportStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ScamCategory>('ALL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<AdminReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [reviewing, setReviewing] = useState<ScamReport | null>(null);
  const [nextStatus, setNextStatus] = useState<ReportStatus>('UNDER_REVIEW');
  const [severityScore, setSeverityScore] = useState(2);
  const [moderatorNotes, setModeratorNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [employerVerificationOverride, setEmployerVerificationOverride] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (categoryFilter !== 'ALL') params.set('scamCategory', categoryFilter);
      if (q.trim()) params.set('q', q.trim());
      params.set('page', String(page));
      params.set('limit', '10');
      const res = await api.get<AdminReportsResponse>(`/admin/reports?${params.toString()}`);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, q, page]);

  useEffect(() => {
    const t = setTimeout(() => loadReports(), 150);
    return () => clearTimeout(t);
  }, [loadReports]);

  const openModeratorModal = (report: ScamReport) => {
    setReviewing(report);
    setNextStatus(report.status === 'SUBMITTED' ? 'UNDER_REVIEW' : report.status);
    setSeverityScore(report.severityScore || 2);
    setModeratorNotes(report.moderatorNotes || '');
    setRejectionReason(report.rejectionReason || '');
    setEmployerVerificationOverride('');
  };

  const submitDecision = async () => {
    if (!reviewing) return;
    if (moderatorNotes.trim().length < 3) {
      toast({
        title: 'Moderator notes required',
        description: 'Enter audit notes explaining your decision.',
        variant: 'warning',
      });
      return;
    }
    if (nextStatus === 'REJECTED' && rejectionReason.trim().length < 3) {
      toast({
        title: 'Rejection reason required',
        description: 'Explain why this report is rejected or unsubstantiated.',
        variant: 'warning',
      });
      return;
    }

    setSaving(true);
    try {
      await api.patch(`/admin/reports/${reviewing.id}/status`, {
        status: nextStatus,
        severityScore,
        moderatorNotes: moderatorNotes.trim(),
        rejectionReason: nextStatus === 'REJECTED' ? rejectionReason.trim() : null,
        employerVerificationStatus: employerVerificationOverride
          ? (employerVerificationOverride as VerificationStatus)
          : undefined,
      });

      toast({
        title: `Report ${reviewing.referenceCode} updated`,
        description: `Status set to ${nextStatus}. Employer trust score recalculated.`,
        variant: 'success',
      });
      setConfirmOpen(false);
      setReviewing(null);
      await loadReports();
    } catch (err) {
      toast({
        title: 'Moderation update failed',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = () => {
    if (nextStatus === 'VERIFIED_INCIDENT' || nextStatus === 'REJECTED') {
      setConfirmOpen(true);
    } else {
      submitDecision();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Report Moderation Queue</h1>
        <p className="text-sm text-slate-600 mt-1">
          Inspect submitted evidence, rule out impersonation, and verify or reject allegations.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search reference code, employer, or reporter..."
              className="pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'ALL' | ReportStatus);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
            aria-label="Filter reports by status"
          >
            <option value="ALL">All Report Statuses</option>
            <option value="SUBMITTED">Submitted (Unverified Allegation)</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="VERIFIED_INCIDENT">Verified Incident</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as 'ALL' | ScamCategory);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
            aria-label="Filter reports by scam category"
          >
            <option value="ALL">All Categories</option>
            {Object.entries(SCAM_CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {/* Reports Table/Cards */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No reports in this queue"
          description="Try adjusting your status or category filters."
        />
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white shadow-soft overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Report</th>
                    <th className="px-4 py-3 font-semibold">Employer</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Evidence</th>
                    <th className="px-4 py-3 font-semibold">Submitted</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 max-w-xs">
                        <span className="block text-[11px] font-mono text-slate-400">
                          {r.referenceCode}
                        </span>
                        <p className="font-semibold text-[#0F172A] line-clamp-1">{r.title}</p>
                        <span className="text-xs text-slate-500">
                          {SCAM_CATEGORY_LABELS[r.scamCategory]} • by {r.reporter?.fullName}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/employers/${r.employer?.slug}`}
                          className="font-medium text-[#2563EB] hover:underline block"
                        >
                          {r.employer?.name}
                        </Link>
                        {r.employer?.verificationStatus && (
                          <div className="mt-1">
                            <VerificationBadge status={r.employer.verificationStatus} />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <ReportStatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Paperclip className="h-3.5 w-3.5" />
                          {r.evidence?.length || 0} file(s)
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(r.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Button size="sm" variant="outline" onClick={() => openModeratorModal(r)}>
                          <Gavel className="h-3.5 w-3.5" />
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Moderation Decision Modal */}
      <Dialog open={Boolean(reviewing)} onOpenChange={(o) => !o && setReviewing(null)}>
        <DialogContent className="max-w-2xl">
          {reviewing && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-400">
                    {reviewing.referenceCode}
                  </span>
                  <ReportStatusBadge status={reviewing.status} />
                </div>
                <DialogTitle className="pt-1">{reviewing.title}</DialogTitle>
                <DialogDescription>
                  Employer: <strong>{reviewing.employer?.name}</strong> • Reporter:{' '}
                  {reviewing.reporter?.fullName} ({reviewing.reporter?.email})
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2">
                  <p className="text-xs text-slate-500">
                    Role: <strong>{reviewing.roleOffered}</strong> • Platform:{' '}
                    <strong>{reviewing.platformFound}</strong> • Financial Loss:{' '}
                    <strong>
                      {reviewing.financialLossAmount
                        ? `${reviewing.financialLossAmount} ${reviewing.currency}`
                        : 'None reported'}
                    </strong>
                  </p>
                  <p className="text-slate-700 whitespace-pre-line">{reviewing.description}</p>
                  {reviewing.redFlags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {reviewing.redFlags.map((flag) => (
                        <Badge key={flag} variant="danger">
                          {flag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Evidence */}
                <div className="space-y-2">
                  <Label>Submitted Evidence ({reviewing.evidence?.length || 0})</Label>
                  {!reviewing.evidence || reviewing.evidence.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No evidence files attached to this report.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {reviewing.evidence.map((ev) => (
                        <li
                          key={ev.id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                        >
                          <span>
                            {ev.originalFileName} ({formatBytes(ev.fileSizeBytes)})
                          </span>
                          <a
                            href={getEvidenceDownloadUrl(ev.fileUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                          >
                            Inspect File <ExternalLink className="h-3 w-3" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Decision controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                  <div className="space-y-1.5">
                    <Label htmlFor="mod-status">New Report Status *</Label>
                    <select
                      id="mod-status"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as ReportStatus)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="SUBMITTED">Submitted (Unverified)</option>
                      <option value="UNDER_REVIEW">Under Review</option>
                      <option value="VERIFIED_INCIDENT">Verified Incident (Impacts Score)</option>
                      <option value="REJECTED">Rejected / Impersonation / Unsubstantiated</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="mod-severity">Incident Severity (1-4)</Label>
                    <select
                      id="mod-severity"
                      value={severityScore}
                      onChange={(e) => setSeverityScore(Number(e.target.value))}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value={1}>1 - Low (Minor Discrepancy)</option>
                      <option value={2}>2 - Medium (Misleading / Unpaid)</option>
                      <option value={3}>3 - High (Fee Demand / Fake Offer)</option>
                      <option value={4}>4 - Critical (Confirmed Financial/ID Fraud)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mod-emp-override">
                    Optional: Update Employer Registry Verification Status
                  </Label>
                  <select
                    id="mod-emp-override"
                    value={employerVerificationOverride}
                    onChange={(e) => setEmployerVerificationOverride(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">Keep current ({reviewing.employer?.verificationStatus})</option>
                    <option value="CAUTION_ADVISORY">Issue Caution Advisory</option>
                    <option value="HIGH_RISK_WARNING">Issue High-Risk Warning</option>
                    <option value="VERIFIED_EMPLOYER">Mark Verified Employer</option>
                    <option value="UNVERIFIED">Reset to Unverified</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mod-notes">Moderator Audit Notes *</Label>
                  <Textarea
                    id="mod-notes"
                    value={moderatorNotes}
                    onChange={(e) => setModeratorNotes(e.target.value)}
                    placeholder="Document verification findings (e.g. checked email headers, verified payment receipt)..."
                  />
                </div>

                {nextStatus === 'REJECTED' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="mod-reject">Rejection Reason *</Label>
                    <Textarea
                      id="mod-reject"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Explain why the report was rejected (e.g. third-party impersonation, insufficient evidence)..."
                    />
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setReviewing(null)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveClick} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Moderation Decision'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={
          nextStatus === 'VERIFIED_INCIDENT'
            ? 'Confirm Verified Scam Incident?'
            : 'Confirm Report Rejection?'
        }
        description={
          nextStatus === 'VERIFIED_INCIDENT'
            ? `Marking ${reviewing?.referenceCode} as VERIFIED_INCIDENT will publish it to the Verified Scam Alerts feed and reduce ${reviewing?.employer?.name}'s trust score.`
            : `Marking ${reviewing?.referenceCode} as REJECTED will close this allegation without affecting the employer's trust score.`
        }
        confirmLabel={nextStatus === 'VERIFIED_INCIDENT' ? 'Verify Incident' : 'Reject Report'}
        variant={nextStatus === 'VERIFIED_INCIDENT' ? 'destructive' : 'default'}
        loading={saving}
        onConfirm={submitDecision}
      />
    </div>
  );
}
