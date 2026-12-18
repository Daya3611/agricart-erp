'use client';

import React, { useState, useEffect } from 'react';
import { UserProfile } from '@/types';
import { AppSidebar } from './app-sidebar';
import { AppHeader } from './app-header';
import { MobileBottomNav } from './mobile-bottom-nav';
import { PushReminderPrompt } from '@/components/pwa/PushReminderPrompt';
import { cn } from '@/lib/utils/cn';

interface AppShellProps {
  user: UserProfile;
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  maxWidth?: string;
}

export function AppShell({
  user,
  children,
  title,
  subtitle,
  maxWidth = 'max-w-7xl',
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);

  // Initialize and persist collapsed state from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('agricart_sidebar_collapsed');
      if (saved !== null) {
        setCollapsed(saved === 'true');
      } else if (window.innerWidth >= 1024 && window.innerWidth < 1280) {
        // Default to compact on 1024-1280px screens
        setCollapsed(true);
      }
    } catch {}
  }, []);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('agricart_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col text-foreground antialiased selection:bg-primary-light selection:text-primary-dark">
      {/* 1. Desktop Persistent Expandable/Collapsible Sidebar (>= 1024px) */}
      <AppSidebar
        user={user}
        collapsed={collapsed}
        className="hidden lg:flex"
      />

      {/* 2. Main Workspace Container synchronized with sidebar width */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-[padding] duration-200',
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        )}
      >
        {/* Compact Responsive Header */}
        <AppHeader
          user={user}
          collapsed={collapsed}
          onToggleCollapse={handleToggleCollapse}
          title={title}
          subtitle={subtitle}
        />

        {/* Main Content Area - padded to avoid mobile bottom navigation overlap */}
        <main
          className="flex-1 px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 lg:pb-8"
          style={{ paddingBottom: 'calc(5.25rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className={cn('mx-auto w-full space-y-5 sm:space-y-6', maxWidth)}>
            <PushReminderPrompt user={user} />
            {children}
          </div>
        </main>
      </div>

      {/* 3. Role-based Mobile Bottom Navigation (< 1024px) */}
      <MobileBottomNav user={user} />
    </div>
  );
}
