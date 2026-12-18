'use client';

import React from 'react';
import { UserProfile } from '@/types';
import { SidebarBrand } from './sidebar-brand';
import { SidebarNavigation } from './sidebar-navigation';
import { SidebarFooter } from './sidebar-footer';
import { cn } from '@/lib/utils/cn';

interface AppSidebarProps {
  user: UserProfile;
  collapsed?: boolean;
  onNavigate?: () => void;
  className?: string;
}

export function AppSidebar({
  user,
  collapsed = false,
  onNavigate,
  className,
}: AppSidebarProps) {
  return (
    <aside
      aria-label="Primary Sidebar Navigation"
      className={cn(
        'fixed left-0 top-0 bottom-0 z-30 flex flex-col justify-between bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-[width] duration-200 select-none',
        collapsed ? 'w-[72px]' : 'w-64',
        className
      )}
    >
      {/* Top Brand Header (aligned with h-16 top bar) */}
      <SidebarBrand collapsed={collapsed} role={user.role} className="shrink-0" />

      {/* Scrollable Navigation Hierarchy */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden thin-scrollbar">
        <SidebarNavigation
          role={user.role}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
      </div>

      {/* Pinned User & Logout Footer */}
      <SidebarFooter user={user} collapsed={collapsed} />
    </aside>
  );
}
