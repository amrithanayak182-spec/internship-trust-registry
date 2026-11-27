'use client';

import React from 'react';
import Link from 'next/link';
import { LayoutDashboard, FileWarning, Star, PlusCircle, Lock } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { DashboardSidebar } from '@/components/layout/dashboard-sidebar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function StudentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, stats, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#2563EB]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F172A]">Student Dashboard Sign-In</h1>
          <p className="text-sm text-slate-600">
            Please sign in to track your submitted scam reports, upload evidence, and manage your reviews.
          </p>
          <Button asChild>
            <Link href="/login">Sign In</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const sidebarItems = [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    {
      href: '/dashboard/reports',
      label: 'My Scam Reports',
      icon: FileWarning,
      badge: stats?.submittedReportsCount ?? 0,
    },
    {
      href: '/dashboard/reviews',
      label: 'My Employer Reviews',
      icon: Star,
      badge: stats?.reviewsCount ?? 0,
    },
    { href: '/report', label: 'Submit New Report', icon: PlusCircle },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col lg:flex-row gap-8">
        <DashboardSidebar
          title={user.fullName}
          subtitle={user.university || user.email}
          items={sidebarItems}
        />
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
