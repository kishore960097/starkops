import React from 'react';
import { Sidebar } from '../components/shell/Sidebar';
import { TopBar } from '../components/shell/TopBar';
import { BottomDock } from '../components/shell/BottomDock';
import { MobileDock } from '../components/shell/MobileDock';
import { Toast } from '../components/ui/Toast';
import { AddAppDrawer } from '../components/services/AddAppDrawer';

interface AppLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function AppLayout({ title, children }: AppLayoutProps) {
  return (
    <div className="min-h-screen relative overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Toast />

      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-4 pb-24 flex gap-5 min-h-screen">
        <Sidebar />

        <div className="flex-1 min-w-0 flex flex-col gap-5">
          <TopBar title={title} />

          <main className="spatial-frame rounded-[34px] p-4 sm:p-6 flex-1 min-w-0 flex flex-col gap-6">
            {children}
          </main>
        </div>
      </div>

      <BottomDock />
      <MobileDock />
      <AddAppDrawer />
    </div>
  );
}
