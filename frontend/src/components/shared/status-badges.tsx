'use client';

import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Clock,
  HelpCircle,
  CheckCircle2,
  XCircle,
  FileSearch,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ReportStatus, VerificationStatus } from '@/lib/types';
import { REPORT_STATUS_LABELS, VERIFICATION_STATUS_LABELS } from '@/lib/utils';

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  switch (status) {
    case 'VERIFIED_EMPLOYER':
      return (
        <Badge variant="success">
          <ShieldCheck className="h-3.5 w-3.5" />
          {VERIFICATION_STATUS_LABELS[status]}
        </Badge>
      );
    case 'PENDING_VERIFICATION':
      return (
        <Badge variant="default">
          <Clock className="h-3.5 w-3.5" />
          {VERIFICATION_STATUS_LABELS[status]}
        </Badge>
      );
    case 'CAUTION_ADVISORY':
      return (
        <Badge variant="warning">
          <AlertTriangle className="h-3.5 w-3.5" />
          {VERIFICATION_STATUS_LABELS[status]}
        </Badge>
      );
    case 'HIGH_RISK_WARNING':
      return (
        <Badge variant="danger">
          <ShieldAlert className="h-3.5 w-3.5" />
          {VERIFICATION_STATUS_LABELS[status]}
        </Badge>
      );
    default:
      return (
        <Badge variant="neutral">
          <HelpCircle className="h-3.5 w-3.5" />
          {VERIFICATION_STATUS_LABELS[status]}
        </Badge>
      );
  }
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  switch (status) {
    case 'VERIFIED_INCIDENT':
      return (
        <Badge variant="danger">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {REPORT_STATUS_LABELS[status]}
        </Badge>
      );
    case 'UNDER_REVIEW':
      return (
        <Badge variant="warning">
          <FileSearch className="h-3.5 w-3.5" />
          {REPORT_STATUS_LABELS[status]}
        </Badge>
      );
    case 'REJECTED':
      return (
        <Badge variant="neutral">
          <XCircle className="h-3.5 w-3.5" />
          {REPORT_STATUS_LABELS[status]}
        </Badge>
      );
    case 'SUBMITTED':
    default:
      return (
        <Badge variant="default">
          <Clock className="h-3.5 w-3.5" />
          {REPORT_STATUS_LABELS[status]}
        </Badge>
      );
  }
}
