'use client';

import React, { useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { api } from '@/lib/api';
import type { AuditLogItem, PaginationMeta } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination } from '@/components/ui/pagination';

interface AuditResponse {
  items: AuditLogItem[];
  pagination: PaginationMeta;
}

export default function AdminAuditLogsPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AuditResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get<AuditResponse>(`/admin/audit-logs?page=${page}&limit=20`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2">
          <ScrollText className="h-6 w-6 text-[#2563EB]" />
          Immutable Moderation Audit Log
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Every report submission, status change, employer verification, and review moderation event.
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : !data ? (
        <p className="text-sm text-red-600">Unable to load audit logs.</p>
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white shadow-soft overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Summary</th>
                    <th className="px-4 py-3 font-semibold">Actor</th>
                    <th className="px-4 py-3 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant="outline">{item.actionType}</Badge>
                      </td>
                      <td className="px-4 py-3 text-[#0F172A]">{item.summary}</td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {item.actor ? `${item.actor.fullName} (${item.actor.role})` : 'System'}
                      </td>
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                        {formatDate(item.createdAt)}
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
    </div>
  );
}
