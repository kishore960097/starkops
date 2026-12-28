import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldAlert, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthLayout } from '../layouts/AuthLayout';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="bg-white border border-slate-200/90 rounded-2xl p-7 sm:p-8 shadow-[0_14px_40px_-14px_rgba(15,23,42,0.12)] space-y-6">
        {/* Clean Typography Header (No Logo Image) */}
        <div className="text-center space-y-1.5">
          <h1 className="text-[24px] font-extrabold tracking-tight text-[#0F172A]">
            STARK<span className="text-[#D61946]">OPS</span>
          </h1>
          <p className="text-[13px] font-medium text-[#475569]">
            Sign in to your operations workspace
          </p>
        </div>

        {/* Clean Light Theme Sign In Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-[13px] font-semibold text-[#1E293B]"
            >
              Email / Username
            </label>
            <div className="relative">
              <UserCheck className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-email"
                type="text"
                inputMode="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@starkops"
                className="login-input w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-300 text-[14px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#D61946] focus:ring-2 focus:ring-[#D61946]/20 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-[13px] font-semibold text-[#1E293B]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="login-input w-full h-11 pl-10 pr-11 rounded-xl bg-white border border-slate-300 text-[14px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#D61946] focus:ring-2 focus:ring-[#D61946]/20 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 cursor-pointer transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#FFE4E6] border border-[#FECDD3] px-3.5 py-2.5 flex items-center gap-2 text-[12.5px] font-semibold text-[#9F1239]"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl font-semibold text-[14px] text-white bg-gradient-to-r from-[#E11D48] to-[#BE123C] hover:brightness-105 active:brightness-95 shadow-sm transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-1"
          >
            {submitting ? 'Signing In…' : 'Sign In'}
          </button>
        </form>

        <div className="pt-1 text-center text-[12px] text-[#64748B]">
          Protected Workspace · Authorized Admin Access Only
        </div>
      </div>
    </AuthLayout>
  );
}
