'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NavItemConfig } from './navigation-config';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';

interface SidebarNavItemProps {
  item: NavItemConfig;
  collapsed: boolean;
  onNavigate?: () => void;
}

export function SidebarNavItem({ item, collapsed, onNavigate }: SidebarNavItemProps) {
  const pathname = usePathname();
  const Icon = item.icon;

  // Path matching logic: exact match for root/dashboards, startsWith for subpaths
  const isActive = item.exactMatch
    ? pathname === item.href
    : pathname === item.href || (pathname.startsWith(item.href + '/') && item.href !== '/');

  if (collapsed) {
    return (
      <Tooltip content={item.label} side="right">
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-label={item.label}
          aria-current={isActive ? 'page' : undefined}
          className={cn(
            'group relative flex h-9 w-9 mx-auto items-center justify-center rounded-lg transition-colors outline-none select-none',
            'focus-visible:ring-2 focus-visible:ring-ring',
            isActive
              ? 'bg-primary text-primary-foreground shadow-2xs'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          <Icon
            className={cn(
              'h-[18px] w-[18px] shrink-0 transition-colors',
              isActive ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-foreground'
            )}
            strokeWidth={1.75}
          />
        </Link>
      </Tooltip>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-label={item.label}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group relative flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-xs font-medium transition-colors outline-none select-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isActive
          ? 'bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-[#4ade80] font-semibold border border-primary/20'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      )}
    >
      <Icon
        className={cn(
          'h-[17px] w-[17px] shrink-0 transition-colors',
          isActive ? 'text-primary dark:text-[#4ade80]' : 'text-muted-foreground group-hover:text-foreground'
        )}
        strokeWidth={1.75}
      />
      <span className="truncate">{item.label}</span>

      {item.badge && (
        <span
          className={cn(
            'ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0',
            isActive
              ? 'bg-primary text-primary-foreground'
              : 'bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-[#4ade80]'
          )}
        >
          {item.badge}
        </span>
      )}
    </Link>
  );
}
