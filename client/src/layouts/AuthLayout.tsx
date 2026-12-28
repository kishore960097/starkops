import React from 'react';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#F8F9FB] text-[#0F172A]">
      <div className="w-full max-w-[410px]">{children}</div>
    </div>
  );
}
