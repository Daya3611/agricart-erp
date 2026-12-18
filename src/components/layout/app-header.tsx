'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Search, Calendar, PanelLeftOpen, PanelLeftClose } from 'lucide-react';
import { UserProfile } from '@/types';
import { NotificationMenu } from './notification-menu';
import { ProfileDropdown } from './profile-dropdown';
import { QuickSearchModal } from './QuickSearchModal';
import { Tooltip } from '@/components/ui/tooltip';

interface AppHeaderProps {
  user: UserProfile;
  collapsed: boolean;
  onToggleCollapse: () => void;
  title?: string;
  subtitle?: string;
}

export function AppHeader({
  user,
  collapsed,
  onToggleCollapse,
  title,
  subtitle,
}: AppHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const homeHref =
    user.role === 'super_admin' || user.role === 'admin'
      ? '/admin/dashboard'
      : user.role === 'manager'
        ? '/manager/dashboard'
        : '/staff/dashboard';

  return (
    <>
      <header className="h-16 bg-card/95 border-b border-border px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sticky top-0 z-20 backdrop-blur-sm">
        {/* Left Section: Mobile Brand OR Desktop Portal Context */}
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Mobile Brand Identity */}
          <Link
            href={homeHref}
            className="lg:hidden flex items-center gap-2 min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg group"
            title="Agricart ERP"
          >
            <div className="relative h-8 w-8 shrink-0 rounded-lg bg-card border border-border p-1 flex items-center justify-center">
              <Image
                src="/logo.png"
                alt="Agricart Logo"
                width={28}
                height={28}
                priority
                className="h-full w-full object-contain"
              />
            </div>
            <span className="font-bold text-sm sm:text-base text-foreground tracking-tight truncate">
              Agricart
            </span>
          </Link>

          {/* Desktop Sidebar Quick-Toggle + Active Workspace Title */}
          <div className="hidden lg:flex items-center gap-3 min-w-0">
            <Tooltip
              content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              side="bottom"
            >
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="h-8 w-8 shrink-0 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </Tooltip>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground truncate leading-tight">
                {title || 'Agricart Operations ERP'}
              </p>
              {subtitle && (
                <p className="text-[11px] text-muted-foreground truncate leading-tight mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Section: Date Badge, Quick Search, Notifications, User Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Operational Date Pill (Desktop) */}
          <div className="hidden xl:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-muted/60 border border-border text-[11px] font-medium text-muted-foreground tabular-nums">
            <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>{todayFormatted}</span>
          </div>

          {/* Search trigger */}
          <Tooltip content="Quick Navigation Search" side="bottom">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="h-9 w-9 sm:w-auto sm:px-3 rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-muted transition-colors flex items-center justify-center gap-2 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              aria-label="Quick Search"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Search</span>
            </button>
          </Tooltip>

          {/* Notifications Popover */}
          <NotificationMenu user={user} />

          {/* User Profile Dropdown */}
          <ProfileDropdown user={user} />
        </div>
      </header>

      {/* Quick Search Dialog */}
      <QuickSearchModal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        role={user.role}
      />
    </>
  );
}
