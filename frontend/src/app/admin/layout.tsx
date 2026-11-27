'use client';

import React from 'react';
import Link from 'next/link';
import {
  BarChart3,
  FileCheck2,
  Building2,
  MessageSquareWarning,
  ScrollText,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { DashboardSidebar } from '@/components/layout/dashboard-sidebar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#DC2626]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F172A]">Admin Moderator Access Only</h1>
          <p className="text-sm text-slate-600">
            This console is restricted to Trust & Safety administrators. Sign in with an
            Admin account to review evidence and moderate the employer registry.
          </p>
          <div className="flex justify-center gap-3">
            <Button asChild>
              <Link href="/login">Sign In as Admin</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Return Home</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const sidebarItems = [
    { href: '/admin', label: 'Analytics Overview', icon: BarChart3 },
    { href: '/admin/reports', label: 'Report Moderation', icon: FileCheck2 },
    { href: '/admin/employers', label: 'Employer Registry', icon: Building2 },
    { href: '/admin/reviews', label: 'Review Moderation', icon: MessageSquareWarning },
    { href: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col lg:flex-row gap-8">
        <DashboardSidebar
          title="Admin Trust Console"
          subtitle={`Moderator: ${user.fullName}`}
          items={sidebarItems}
        />
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
