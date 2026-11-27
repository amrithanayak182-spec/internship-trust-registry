'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Employer } from '@/lib/types';

const schema = z.object({
  name: z.string().min(2, 'Company name is required'),
  domain: z.string().optional(),
  website: z
    .string()
    .optional()
    .refine((v) => !v || /^https?:\/\/.+/.test(v), {
      message: 'Include http:// or https://',
    }),
  industry: z.string().min(2, 'Industry is required'),
  headquarters: z.string().optional(),
  companySize: z.string().optional(),
  description: z.string().min(10, 'Provide at least 10 characters describing the employer'),
});

type Values = z.infer<typeof schema>;

interface AddEmployerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (employer: Employer) => void;
}

export function AddEmployerModal({ open, onOpenChange, onCreated }: AddEmployerModalProps) {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: Values) => {
    setSubmitting(true);
    try {
      const res = await api.post<{ employer: Employer }>('/employers', values);
      toast({
        title: 'Employer added to registry',
        description: `"${res.employer.name}" was added with UNVERIFIED status.`,
        variant: 'success',
      });
      reset();
      onOpenChange(false);
      onCreated(res.employer);
    } catch (err) {
      toast({
        title: 'Could not add employer',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#2563EB]" />
            Add Employer to Registry
          </DialogTitle>
          <DialogDescription>
            New employers enter as <strong>Unverified</strong> until reviewed by moderators.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="emp-name">Company / Organization Name *</Label>
            <Input id="emp-name" placeholder="e.g. Acme Tech Labs" {...register('name')} />
            {errors.name && <p className="text-xs text-[#DC2626]">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="emp-industry">Industry *</Label>
              <Input
                id="emp-industry"
                placeholder="e.g. Software, FinTech"
                {...register('industry')}
              />
              {errors.industry && (
                <p className="text-xs text-[#DC2626]">{errors.industry.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-domain">Official Domain</Label>
              <Input id="emp-domain" placeholder="acmetech.com" {...register('domain')} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="emp-website">Website URL</Label>
              <Input
                id="emp-website"
                placeholder="https://acmetech.com"
                {...register('website')}
              />
              {errors.website && (
                <p className="text-xs text-[#DC2626]">{errors.website.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-hq">Headquarters / Location</Label>
              <Input id="emp-hq" placeholder="Austin, TX or Remote" {...register('headquarters')} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="emp-desc">Company Description *</Label>
            <Textarea
              id="emp-desc"
              placeholder="Briefly describe what the organization does or claims to offer..."
              {...register('description')}
            />
            {errors.description && (
              <p className="text-xs text-[#DC2626]">{errors.description.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Adding...' : 'Add Employer'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
