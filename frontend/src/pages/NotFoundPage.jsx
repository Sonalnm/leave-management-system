import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const NotFoundPage = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const home = isAuthenticated ? (isAdmin ? '/admin/dashboard' : '/dashboard') : '/login';

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-6">
      <div className="text-center max-w-md space-y-4">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Compass className="h-7 w-7" />
        </div>
        <h1 className="text-4xl font-extrabold text-slate-900 tabular-nums">404</h1>
        <p className="text-lg font-semibold text-slate-800">Page not found</p>
        <p className="text-sm text-slate-500">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="pt-2">
          <Link to={home} className="btn-primary">
            <ArrowLeft className="h-4 w-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};
