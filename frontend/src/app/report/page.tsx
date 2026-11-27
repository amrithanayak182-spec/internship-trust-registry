'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  FileWarning,
  UploadCloud,
  X,
  Plus,
  Scale,
  FileText,
  Lock,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/components/ui/toast';
import type { Employer, ScamCategory } from '@/lib/types';
import { SCAM_CATEGORY_LABELS, formatBytes } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AddEmployerModal } from '@/components/shared/add-employer-modal';

const COMMON_RED_FLAGS = [
  'Requested upfront fee',
  'No live interview',
  'WhatsApp/Telegram-only interview',
  'Gmail/unofficial recruiter domain',
  'Fake equipment check',
  'Bait-and-switch compensation',
  'Requested sensitive ID/passport early',
  'Pressure to pay within 24 hours',
];

const reportFormSchema = z.object({
  employerId: z.string().uuid('Please select an employer'),
  scamCategory: z.enum([
    'REGISTRATION_FEE_SCAM',
    'FAKE_COMPANY',
    'MISLEADING_DESCRIPTION',
    'UNPAID_EXPLOITATION',
    'FAKE_RECRUITMENT',
    'IDENTITY_THEFT_PHISHING',
    'OTHER',
  ]),
  title: z.string().min(5, 'Provide a concise incident title (min 5 chars)'),
  roleOffered: z.string().min(2, 'Role offered is required'),
  platformFound: z.string().min(2, 'Platform where you found this role is required'),
  incidentDate: z.string().min(1, 'Incident date is required'),
  financialLossAmount: z.string().optional(),
  currency: z.string().default('USD'),
  description: z.string().min(25, 'Describe what happened in at least 25 characters'),
  isAnonymousPublic: z.boolean().default(true),
});

type ReportFormValues = z.infer<typeof reportFormSchema>;

function ReportPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [employers, setEmployers] = useState<Employer[]>([]);
  const [selectedFlags, setSelectedFlags] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [addEmployerOpen, setAddEmployerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const preselectedEmployerId = searchParams.get('employerId') || '';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      employerId: preselectedEmployerId,
      scamCategory: 'REGISTRATION_FEE_SCAM',
      currency: 'USD',
      isAnonymousPublic: true,
      incidentDate: new Date().toISOString().slice(0, 10),
    },
  });

  useEffect(() => {
    api
      .get<{ items: Employer[] }>('/employers?limit=50&sortBy=newest')
      .then((res) => setEmployers(res.items))
      .catch(() => setEmployers([]));
  }, []);

  useEffect(() => {
    if (preselectedEmployerId) {
      setValue('employerId', preselectedEmployerId);
    }
  }, [preselectedEmployerId, setValue]);

  const toggleFlag = (flag: string) => {
    setSelectedFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const incoming = Array.from(e.target.files);
    const combined = [...files, ...incoming].slice(0, 5);
    setFiles(combined);
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const onSubmit = async (values: ReportFormValues) => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('employerId', values.employerId);
      formData.append('scamCategory', values.scamCategory);
      formData.append('title', values.title);
      formData.append('roleOffered', values.roleOffered);
      formData.append('platformFound', values.platformFound);
      formData.append('incidentDate', values.incidentDate);
      if (values.financialLossAmount && Number(values.financialLossAmount) > 0) {
        formData.append('financialLossAmount', values.financialLossAmount);
      }
      formData.append('currency', values.currency);
      formData.append('description', values.description);
      formData.append('redFlags', JSON.stringify(selectedFlags));
      formData.append('isAnonymousPublic', String(values.isAnonymousPublic));

      files.forEach((file) => {
        formData.append('evidence', file);
      });

      const res = await api.post<{ report: { referenceCode: string } }>('/reports', formData);
      toast({
        title: `Report ${res.report.referenceCode} submitted`,
        description:
          'Entered as an Unverified Allegation. Track moderation status in your dashboard.',
        variant: 'success',
      });
      router.push('/dashboard/reports');
    } catch (err) {
      toast({
        title: 'Submission failed',
        description: err instanceof ApiError ? err.message : 'Unable to submit report.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="text-center p-8 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#2563EB]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F172A]">
            Sign In Required to Submit a Report
          </h1>
          <p className="text-sm text-slate-600">
            We require verified student accounts to prevent spam and allow moderators to
            follow up on evidence. Your public display can remain completely anonymous.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Button asChild>
              <Link href="/login">Sign In</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/register">Create Student Account</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] flex items-center gap-2.5">
          <FileWarning className="h-7 w-7 text-[#DC2626]" />
          Report Suspected Internship Scam
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Provide accurate details and upload supporting evidence (screenshots, emails, receipts, or offer PDFs).
        </p>
      </div>

      {/* Due-process notice */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex items-start gap-3">
        <Scale className="h-5 w-5 text-[#2563EB] shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          <strong>Fair Review Policy:</strong> Submitting this form creates an{' '}
          <strong>Unverified Allegation</strong> (`SUBMITTED`) and will{' '}
          <strong>not</strong> automatically mark the employer as fraudulent or reduce its trust
          score. Moderators review evidence before issuing any verified warning.
        </p>
      </div>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Incident Details & Supporting Evidence</CardTitle>
          <CardDescription>Fields marked with * are required.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Employer select + Add new */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="employerId">Employer / Organization *</Label>
                <button
                  type="button"
                  onClick={() => setAddEmployerOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Company not listed? Add it
                </button>
              </div>
              <select
                id="employerId"
                {...register('employerId')}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#1E293B]"
              >
                <option value="">Select an employer...</option>
                {employers.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.industry})
                  </option>
                ))}
              </select>
              {errors.employerId && (
                <p className="text-xs text-[#DC2626]">{errors.employerId.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="scamCategory">Scam / Issue Category *</Label>
                <select
                  id="scamCategory"
                  {...register('scamCategory')}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  {(Object.keys(SCAM_CATEGORY_LABELS) as ScamCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {SCAM_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="incidentDate">Incident Date *</Label>
                <Input id="incidentDate" type="date" {...register('incidentDate')} />
                {errors.incidentDate && (
                  <p className="text-xs text-[#DC2626]">{errors.incidentDate.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="title">Report Title *</Label>
              <Input
                id="title"
                placeholder="e.g. Demanded $150 onboarding registration fee before issuing stipend contract"
                {...register('title')}
              />
              {errors.title && (
                <p className="text-xs text-[#DC2626]">{errors.title.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="roleOffered">Role Offered *</Label>
                <Input
                  id="roleOffered"
                  placeholder="Software Engineer Intern"
                  {...register('roleOffered')}
                />
                {errors.roleOffered && (
                  <p className="text-xs text-[#DC2626]">{errors.roleOffered.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="platformFound">Platform Found On *</Label>
                <Input
                  id="platformFound"
                  placeholder="LinkedIn, WhatsApp, Email..."
                  {...register('platformFound')}
                />
                {errors.platformFound && (
                  <p className="text-xs text-[#DC2626]">{errors.platformFound.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="financialLossAmount">Fee Demanded / Loss (USD)</Label>
                <Input
                  id="financialLossAmount"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0"
                  {...register('financialLossAmount')}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Observed Red Flags (Select all that apply)</Label>
              <div className="flex flex-wrap gap-2">
                {COMMON_RED_FLAGS.map((flag) => {
                  const selected = selectedFlags.includes(flag);
                  return (
                    <button
                      key={flag}
                      type="button"
                      onClick={() => toggleFlag(flag)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        selected
                          ? 'border-[#DC2626] bg-red-50 text-[#DC2626]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {flag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Detailed Account *</Label>
              <Textarea
                id="description"
                rows={5}
                placeholder="Describe the timeline, recruiter email domains, payment demands, or contract inconsistencies..."
                {...register('description')}
              />
              {errors.description && (
                <p className="text-xs text-[#DC2626]">{errors.description.message}</p>
              )}
            </div>

            {/* Evidence File Upload */}
            <div className="space-y-2">
              <Label>Supporting Evidence (Up to 5 files: PNG, JPG, WEBP, PDF, TXT — max 5MB each)</Label>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 cursor-pointer hover:border-[#2563EB] hover:bg-blue-50/30 transition-colors">
                <UploadCloud className="h-7 w-7 text-[#2563EB]" />
                <span className="mt-2 text-sm font-medium text-[#0F172A]">
                  Click to attach screenshots, offer letters, or receipts
                </span>
                <span className="text-xs text-slate-500 mt-0.5">
                  Stored securely on the server for moderator verification
                </span>
                <input
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {files.length > 0 && (
                <ul className="space-y-2 pt-1">
                  {files.map((file, idx) => (
                    <li
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <FileText className="h-4 w-4 text-[#2563EB] shrink-0" />
                        <span className="font-medium text-[#0F172A] truncate">
                          {file.name}
                        </span>
                        <span className="text-slate-400">({formatBytes(file.size)})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="text-slate-400 hover:text-[#DC2626] p-1"
                        aria-label="Remove file"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                {...register('isAnonymousPublic')}
                className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
              />
              Keep my name anonymous on public employer/warning views
            </label>

            <div className="pt-2 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Submitting Report...' : 'Submit Scam Report'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <AddEmployerModal
        open={addEmployerOpen}
        onOpenChange={setAddEmployerOpen}
        onCreated={(emp) => {
          setEmployers((prev) => [emp, ...prev]);
          setValue('employerId', emp.id, { shouldValidate: true });
        }}
      />
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <ReportPageContent />
    </Suspense>
  );
}
