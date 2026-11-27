'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileWarning,
  Paperclip,
  Trash2,
  Eye,
  UploadCloud,
  ExternalLink,
} from 'lucide-react';
import { api, ApiError, getEvidenceDownloadUrl } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/components/ui/toast';
import type { ReportStatus, ScamReport } from '@/lib/types';
import { SCAM_CATEGORY_LABELS, formatBytes, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ReportStatusBadge } from '@/components/shared/status-badges';

export default function StudentReportsPage() {
  const { refreshUser } = useAuth();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'ALL' | ReportStatus>('ALL');
  const [reports, setReports] = useState<ScamReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<ScamReport | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<ScamReport | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [uploadingExtra, setUploadingExtra] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== 'ALL' ? `?status=${statusFilter}` : '';
      const res = await api.get<{ items: ScamReport[] }>(`/reports/my${qs}`);
      setReports(res.items);
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await api.delete(`/reports/${withdrawTarget.id}`);
      toast({
        title: 'Report withdrawn',
        description: `Report ${withdrawTarget.referenceCode} has been removed.`,
        variant: 'success',
      });
      setWithdrawTarget(null);
      await Promise.all([loadReports(), refreshUser()]);
    } catch (err) {
      toast({
        title: 'Could not withdraw report',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setWithdrawing(false);
    }
  };

  const handleUploadExtraEvidence = async (
    reportId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploadingExtra(true);
    try {
      const fd = new FormData();
      Array.from(e.target.files).forEach((file) => fd.append('evidence', file));
      await api.post(`/reports/${reportId}/evidence`, fd);
      toast({
        title: 'Evidence attached',
        description: 'New supporting files were uploaded for moderator review.',
        variant: 'success',
      });
      await loadReports();
      const updated = await api.get<{ report: ScamReport }>(`/reports/${reportId}`);
      setSelectedReport(updated.report);
    } catch (err) {
      toast({
        title: 'Upload failed',
        description: err instanceof ApiError ? err.message : 'Unable to upload files.',
        variant: 'error',
      });
    } finally {
      setUploadingExtra(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">My Submitted Reports</h1>
          <p className="text-sm text-slate-600 mt-1">
            Track moderator status updates, review audit history, and attach additional evidence.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ReportStatus)}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          aria-label="Filter my reports by status"
        >
          <option value="ALL">All Statuses</option>
          <option value="SUBMITTED">Unverified Allegation (Submitted)</option>
          <option value="UNDER_REVIEW">Under Moderator Review</option>
          <option value="VERIFIED_INCIDENT">Verified Incident</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={FileWarning}
          title="No reports found"
          description="You don’t have any reports matching this filter."
          action={
            <Button asChild>
              <Link href="/report">Submit a Scam Report</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <Card key={report.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {report.referenceCode}
                    </span>
                    <ReportStatusBadge status={report.status} />
                    <Badge variant="outline">
                      {SCAM_CATEGORY_LABELS[report.scamCategory]}
                    </Badge>
                  </div>
                  <span className="text-xs text-slate-400">
                    Submitted {formatDate(report.createdAt)}
                  </span>
                </div>

                <div>
                  <h2 className="font-bold text-[#0F172A]">{report.title}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Employer:{' '}
                    <Link
                      href={`/employers/${report.employer?.slug}`}
                      className="font-semibold text-[#2563EB] hover:underline"
                    >
                      {report.employer?.name}
                    </Link>{' '}
                    • Role: {report.roleOffered} • Platform: {report.platformFound}
                  </p>
                </div>

                {report.moderatorNotes && (
                  <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700 border border-slate-200">
                    <strong className="text-[#0F172A]">Moderator Update:</strong>{' '}
                    {report.moderatorNotes}
                  </div>
                )}

                {report.rejectionReason && (
                  <div className="rounded-lg bg-red-50/70 p-3 text-xs text-red-900 border border-red-200">
                    <strong>Rejection Reason:</strong> {report.rejectionReason}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <Paperclip className="h-3.5 w-3.5" />
                    {report.evidence?.length || 0} evidence file(s)
                  </span>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedReport(report)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Timeline & Evidence
                    </Button>
                    {report.status === 'SUBMITTED' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[#DC2626] hover:bg-red-50 hover:text-[#DC2626]"
                        onClick={() => setWithdrawTarget(report)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Withdraw
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Detail & Timeline Modal */}
      <Dialog
        open={Boolean(selectedReport)}
        onOpenChange={(o) => !o && setSelectedReport(null)}
      >
        <DialogContent className="max-w-2xl">
          {selectedReport && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-400">
                    {selectedReport.referenceCode}
                  </span>
                  <ReportStatusBadge status={selectedReport.status} />
                </div>
                <DialogTitle className="pt-1">{selectedReport.title}</DialogTitle>
                <DialogDescription>
                  Employer: {selectedReport.employer?.name} • Incident Date:{' '}
                  {formatDate(selectedReport.incidentDate)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 text-sm">
                <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                  {selectedReport.description}
                </p>

                {/* Evidence List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-[#0F172A]">Attached Evidence</h4>
                    {selectedReport.status !== 'REJECTED' && (
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] cursor-pointer hover:underline">
                        <UploadCloud className="h-4 w-4" />
                        {uploadingExtra ? 'Uploading...' : 'Add More Evidence'}
                        <input
                          type="file"
                          multiple
                          accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
                          onChange={(e) => handleUploadExtraEvidence(selectedReport.id, e)}
                          className="hidden"
                          disabled={uploadingExtra}
                        />
                      </label>
                    )}
                  </div>

                  {!selectedReport.evidence || selectedReport.evidence.length === 0 ? (
                    <p className="text-xs text-slate-500">No files attached.</p>
                  ) : (
                    <ul className="space-y-2">
                      {selectedReport.evidence.map((ev) => (
                        <li
                          key={ev.id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span>
                            <strong className="text-[#0F172A]">{ev.originalFileName}</strong>{' '}
                            <span className="text-slate-400">
                              ({formatBytes(ev.fileSizeBytes)})
                            </span>
                          </span>
                          <a
                            href={getEvidenceDownloadUrl(ev.fileUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                          >
                            View <ExternalLink className="h-3 w-3" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Status Timeline */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-[#0F172A]">Verification Timeline</h4>
                  <div className="space-y-2 border-l-2 border-slate-200 pl-4">
                    {(selectedReport.statusHistory || []).map((item) => (
                      <div key={item.id} className="text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#0F172A]">
                            {item.toStatus}
                          </span>
                          <span className="text-slate-400">
                            {formatDate(item.createdAt)}
                          </span>
                        </div>
                        {item.note && <p className="text-slate-600 mt-0.5">{item.note}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        onOpenChange={(o) => !o && setWithdrawTarget(null)}
        title="Withdraw Unreviewed Report?"
        description={`Are you sure you want to withdraw report ${withdrawTarget?.referenceCode}? This action cannot be undone.`}
        confirmLabel="Withdraw Report"
        variant="destructive"
        loading={withdrawing}
        onConfirm={handleWithdraw}
      />
    </div>
  );
}
