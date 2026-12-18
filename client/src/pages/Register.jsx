import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, ShieldCheck, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui';

export default function Register() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-700 ring-1 ring-primary-200">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <Activity className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
          GlycoTrack AI
        </div>

        <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
          Administrator Provisioning Required
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Public self-registration is disabled. New Patient and Doctor accounts can only be
          created by a verified system administrator from the Admin Console.
        </p>

        <div className="mt-6">
          <Link to="/login" className="block">
            <Button icon={ArrowLeft} size="lg" className="w-full">
              Return to Sign In
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
