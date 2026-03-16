// ============================================
// GlycoTrack AI - Login Page
// ============================================

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const [email, setEmail] = useState('arun@glycotrack.com');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Left panel - branding */}
      <div className="hidden w-1/2 items-center justify-center gradient-primary lg:flex">
        <div className="max-w-md px-8 text-center text-white">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
            <Heart className="h-10 w-10 text-white" />
          </div>
          <h1 className="mb-3 text-4xl font-bold">GlycoTrack AI</h1>
          <p className="text-lg text-blue-100">
            Your intelligent diabetes self-management companion. Track glucose, meals,
            medications, and get AI-powered insights — all in one place.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4 text-sm">
            <div className="rounded-xl bg-white/10 px-3 py-4 backdrop-blur-sm">
              <p className="text-2xl font-bold">24/7</p>
              <p className="text-blue-100">Tracking</p>
            </div>
            <div className="rounded-xl bg-white/10 px-3 py-4 backdrop-blur-sm">
              <p className="text-2xl font-bold">AI</p>
              <p className="text-blue-100">Insights</p>
            </div>
            <div className="rounded-xl bg-white/10 px-3 py-4 backdrop-blur-sm">
              <p className="text-2xl font-bold">100%</p>
              <p className="text-blue-100">Free</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - form */}
      <div className="flex w-full items-center justify-center px-6 lg:w-1/2">
        <div className="w-full max-w-md animate-fade-in">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center justify-center gap-2 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary">
              <Heart className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">GlycoTrack AI</h1>
          </div>

          <h2 className="mb-2 text-2xl font-bold text-gray-900">Welcome back</h2>
          <p className="mb-8 text-gray-500">Sign in to continue managing your health</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition-all focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-11 text-sm outline-none transition-all focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-200 transition-all hover:bg-primary-700 hover:shadow-xl disabled:opacity-60"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-primary-600 hover:text-primary-700">
              Create one
            </Link>
          </p>

          {/* Demo credentials */}
          <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm">
            <p className="mb-1 font-semibold text-blue-800">Demo Credentials</p>
            <p className="text-blue-700">Patient: arun@glycotrack.com</p>
            <p className="text-blue-700">Doctor: priya@glycotrack.com</p>
            <p className="text-blue-700">Caregiver: meena@glycotrack.com</p>
            <p className="text-blue-600">Password: password123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
