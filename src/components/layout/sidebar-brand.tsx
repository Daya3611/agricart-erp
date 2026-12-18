'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { UserRole } from '@/types';
import { cn } from '@/lib/utils/cn';
import { MediaPreview } from '@/components/media/media-preview';

interface SidebarBrandProps {
  collapsed: boolean;
  role: UserRole;
  className?: string;
}

export function SidebarBrand({ collapsed, role, className }: SidebarBrandProps) {
  const [logoUrl, setLogoUrl] = useState<string>('/logo.png');
  const [brandName, setBrandName] = useState<string>('Agricart ERP');

  useEffect(() => {
    let active = true;
    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.settings) return;
        const resolved =
          data.settings.companyLogoUrl ||
          data.settings.reportingConfig?.organization?.companyLogoUrl;
        if (resolved) setLogoUrl(resolved);
        if (data.settings.companyName) {
          setBrandName(
            data.settings.companyName.includes('Agricart') ? 'Agricart ERP' : data.settings.companyName
          );
        }
      })
      .catch(() => {
        // Fallback to static /logo.png quietly
      });
    return () => {
      active = false;
    };
  }, []);

  const homeHref =
    role === 'super_admin' || role === 'admin'
      ? '/admin/dashboard'
      : role === 'manager'
        ? '/manager/dashboard'
        : '/staff/dashboard';

  return (
    <div
      className={cn(
        'h-16 flex items-center border-b border-sidebar-border bg-sidebar px-4 transition-colors',
        collapsed ? 'justify-center px-2' : 'gap-2.5',
        className
      )}
    >
      <Link
        href={homeHref}
        className={cn(
          'flex items-center gap-2.5 group outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg px-1 py-1 transition-colors min-w-0',
          collapsed ? 'justify-center w-full px-0' : 'w-full'
        )}
        title={brandName}
      >
        <div className="relative h-9 w-9 shrink-0 rounded-lg bg-card border border-border p-1 flex items-center justify-center group-hover:border-primary/40 transition-colors overflow-hidden">
          <MediaPreview
            src={logoUrl}
            alt="Agricart FPC Logo"
            variant="logo"
            shape="rounded"
            className="h-full w-full border-0 p-0 bg-transparent"
          />
        </div>

        {!collapsed && (
          <div className="min-w-0 overflow-hidden whitespace-nowrap">
            <span className="block font-bold text-sm text-foreground leading-tight tracking-tight truncate group-hover:text-primary transition-colors">
              {brandName}
            </span>
            <span className="block text-[11px] text-muted-foreground leading-tight truncate">
              Operations Portal
            </span>
          </div>
        )}
      </Link>
    </div>
  );
}
