import { Navigate } from "react-router-dom";
import { Spinner } from "../components/common/Spinner.jsx";
import { LoginForm } from "../features/auth/LoginForm.jsx";
import { useAuth } from "../hooks/useAuth.js";

export function LoginPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--kraft)]">
        <Spinner />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--kraft)] px-4 py-12">
      <div className="notebook-sheet w-full max-w-[460px]">
        <h1 className="nb-h1">
          <span className="nb-highlight">Welcome back</span>
        </h1>
        <p className="mt-2 mb-6 text-[15px] text-[var(--muted)]">
          Sign in to manage your exam schedule and study streaks.
        </p>
        <LoginForm />
      </div>
    </div>
  );
}
