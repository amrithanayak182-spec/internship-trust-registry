import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Scale, Lock } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-[#0F172A] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <span className="text-base font-bold">
                Internship Scam Reporting & Employer Trust Registry
              </span>
            </div>
            <p className="max-w-md text-sm text-slate-400 leading-relaxed">
              An evidence-driven student protection registry. Every employer trust score
              transparently separates unverified allegations from moderator-verified incidents.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5 text-[#2563EB]" /> Due-Process Verification
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#16A34A]" /> Evidence-Backed Reviews
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Platform
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/employers" className="hover:text-white transition-colors">
                  Explore Employers
                </Link>
              </li>
              <li>
                <Link href="/warnings" className="hover:text-white transition-colors">
                  Verified Scam Warnings
                </Link>
              </li>
              <li>
                <Link href="/report" className="hover:text-white transition-colors">
                  Submit a Scam Report
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Accounts & Governance
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/dashboard" className="hover:text-white transition-colors">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white transition-colors">
                  Admin Moderation
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Internship Trust Registry. Built for student safety.</p>
          <p>Unverified allegations never automatically mark an employer as fraudulent.</p>
        </div>
      </div>
    </footer>
  );
}
