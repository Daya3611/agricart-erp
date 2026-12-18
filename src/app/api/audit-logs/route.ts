import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/permissions';
import { fetchCollection } from '@/lib/firebase/firestore';
import { ERP_COLLECTIONS } from '@/lib/firebase/collections';
import { AuditLog } from '@/types';

export async function GET(req: Request) {
  try {
    const sessionUser = await requireAdmin();
    const { searchParams } = new URL(req.url);
    const limitParam = parseInt(searchParams.get('limit') || '100', 10);
    const limit = Math.min(300, Math.max(1, isNaN(limitParam) ? 100 : limitParam));

    const logs = (await fetchCollection(
      ERP_COLLECTIONS.auditLogs,
      [],
      { orderBy: { field: 'createdAt', direction: 'desc' }, limit }
    )) as AuditLog[];

    return NextResponse.json({ success: true, logs, total: logs.length });
  } catch (err: any) {
    const status = err.message.startsWith('UNAUTHORIZED') ? 401 : err.message.startsWith('FORBIDDEN') ? 403 : 500;
    return NextResponse.json({ success: false, error: err.message, logs: [] }, { status });
  }
}
