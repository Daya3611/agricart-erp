import { fetchCollection, fetchDocument } from '@/lib/firebase/firestore';
import { ERP_COLLECTIONS } from '@/lib/firebase/collections';
import { Department, Center } from '@/types';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const CACHE_TTL_MS = 60 * 1000; // 60 seconds TTL

let cachedDepartments: CacheEntry<Department[]> | null = null;
let cachedCenters: CacheEntry<Center[]> | null = null;

export async function getCachedDepartments(includeAll = false): Promise<Department[]> {
  const now = Date.now();
  if (!cachedDepartments || now - cachedDepartments.timestamp > CACHE_TTL_MS) {
    try {
      const depts = (await fetchCollection(ERP_COLLECTIONS.departments)) as Department[];
      cachedDepartments = { data: depts, timestamp: now };
    } catch (err) {
      console.error('Error fetching departments for cache:', err);
      return cachedDepartments?.data || [];
    }
  }

  const all = cachedDepartments.data;
  return includeAll ? all : all.filter((d) => d.active !== false);
}

export async function getCachedCenters(includeAll = false): Promise<Center[]> {
  const now = Date.now();
  if (!cachedCenters || now - cachedCenters.timestamp > CACHE_TTL_MS) {
    try {
      const centers = (await fetchCollection(ERP_COLLECTIONS.centers)) as Center[];
      cachedCenters = { data: centers, timestamp: now };
    } catch (err) {
      console.error('Error fetching centers for cache:', err);
      return cachedCenters?.data || [];
    }
  }

  const all = cachedCenters.data;
  return includeAll ? all : all.filter((c) => c.active !== false);
}

export async function getCachedDepartmentById(deptId: string): Promise<Department | null> {
  if (!deptId) return null;
  const depts = await getCachedDepartments(true);
  const found = depts.find((d) => d.id === deptId);
  if (found) return found;

  // Fallback to direct fetch in case of newly created document
  try {
    const doc = (await fetchDocument(ERP_COLLECTIONS.departments, deptId)) as Department | null;
    return doc;
  } catch {
    return null;
  }
}

export async function getCachedCenterById(centerId: string): Promise<Center | null> {
  if (!centerId) return null;
  const centers = await getCachedCenters(true);
  const found = centers.find((c) => c.id === centerId);
  if (found) return found;

  // Fallback to direct fetch
  try {
    const doc = (await fetchDocument(ERP_COLLECTIONS.centers, centerId)) as Center | null;
    return doc;
  } catch {
    return null;
  }
}

export function invalidateMasterCache(type?: 'departments' | 'centers'): void {
  if (!type || type === 'departments') {
    cachedDepartments = null;
  }
  if (!type || type === 'centers') {
    cachedCenters = null;
  }
}

