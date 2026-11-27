'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, ShieldCheck, RefreshCw, Edit3 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import type { Employer, VerificationStatus } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { VerificationBadge } from '@/components/shared/status-badges';
import { TrustScorePill } from '@/components/shared/trust-score-badge';

export default function AdminEmployersPage() {
  const { toast } = useToast();
  const [q, setQ] = useState('');
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Employer | null>(null);
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>('UNVERIFIED');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [domain, setDomain] = useState('');
  const [verificationNotes, setVerificationNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadEmployers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
      const res = await api.get<{ items: Employer[] }>(`/admin/employers${qs}`);
      setEmployers(res.items);
    } catch {
      setEmployers([]);
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    const t = setTimeout(() => loadEmployers(), 150);
    return () => clearTimeout(t);
  }, [loadEmployers]);

  const openEdit = (emp: Employer) => {
    setEditing(emp);
    setVerificationStatus(emp.verificationStatus);
    setRegistrationNumber(emp.registrationNumber || '');
    setDomain(emp.domain || '');
    setVerificationNotes(emp.verificationNotes || '');
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await api.patch(`/employers/${editing.id}`, {
        verificationStatus,
        registrationNumber,
        domain,
        verificationNotes,
      });
      toast({
        title: 'Employer verification updated',
        description: `${editing.name} updated and trust score recalculated.`,
        variant: 'success',
      });
      setEditing(null);
      await loadEmployers();
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : 'Unable to update employer.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRecalculate = async (emp: Employer) => {
    try {
      await api.post(`/employers/${emp.id}/recalculate-trust`);
      toast({
        title: 'Trust score recalculated',
        description: `${emp.name} trust metrics refreshed.`,
        variant: 'success',
      });
      await loadEmployers();
    } catch {
      toast({ title: 'Recalculation failed', variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Employer Registry Governance</h1>
          <p className="text-sm text-slate-600 mt-1">
            Verify corporate registrations, official domains, and manage safety advisories.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search employers..."
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Employer</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Trust Score</th>
                  <th className="px-4 py-3 font-semibold">Incidents / Pending</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employers.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/employers/${emp.slug}`}
                        className="font-semibold text-[#0F172A] hover:text-[#2563EB]"
                      >
                        {emp.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {emp.industry} • {emp.domain || 'No domain'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <VerificationBadge status={emp.verificationStatus} />
                    </td>
                    <td className="px-4 py-3.5">
                      <TrustScorePill score={emp.trustScore} size="sm" />
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="text-[#DC2626] font-semibold">
                        {emp.verifiedIncidentsCount} verified
                      </span>{' '}
                      /{' '}
                      <span className="text-amber-700">
                        {emp.unverifiedReportsCount + emp.underReviewReportsCount} pending
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRecalculate(emp)}
                        title="Recalculate trust score"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openEdit(emp)}>
                        <Edit3 className="h-3.5 w-3.5" />
                        Verify / Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg">
          {editing && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                  Manage {editing.name}
                </DialogTitle>
                <DialogDescription>
                  Changes immediately recalculate the employer’s transparent trust score and log an audit entry.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Verification Status</Label>
                  <select
                    value={verificationStatus}
                    onChange={(e) =>
                      setVerificationStatus(e.target.value as VerificationStatus)
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="UNVERIFIED">Unverified</option>
                    <option value="PENDING_VERIFICATION">Pending Verification</option>
                    <option value="VERIFIED_EMPLOYER">Verified Employer</option>
                    <option value="CAUTION_ADVISORY">Caution Advisory</option>
                    <option value="HIGH_RISK_WARNING">High-Risk Warning</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Official Domain</Label>
                    <Input
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      placeholder="company.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Corporate Registration #</Label>
                    <Input
                      value={registrationNumber}
                      onChange={(e) => setRegistrationNumber(e.target.value)}
                      placeholder="DE-CORP-..."
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Verification Notes</Label>
                  <Textarea
                    value={verificationNotes}
                    onChange={(e) => setVerificationNotes(e.target.value)}
                    placeholder="Notes on domain ownership, corporate registry check, or advisories..."
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
