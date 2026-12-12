import { useState } from "react";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { FormField, INPUT_BASE_CLASS } from "../components/common/FormField";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { MainLayout } from "../layouts/MainLayout";
import { extractApiError } from "../services/vehicleService";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!password) {
      nextErrors.password = "Password is required.";
    }
    setErrors(nextErrors);
    setApiError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      if (redirectTarget) {
        navigate(redirectTarget, { replace: true });
      } else if (user.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/vehicles", { replace: true });
      }
    } catch (err) {
      setApiError(extractApiError(err, "Unable to sign in. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-5">
        <Card className="flex flex-col justify-between border-[#101828] bg-[#101828] text-white lg:col-span-2">
          <div className="space-y-4">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
              <ShieldCheck className="h-6 w-6 text-[#06B6D4]" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Welcome back to RentSure AI
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Sign in to reserve vehicles, review transparent server-calculated
              pricing, complete simulated demo payments, and manage bookings.
            </p>
          </div>
          <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
            Protected by scrypt password hashing and database-verified JWT
            authorization.
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <StatusBadge tone="info">Account Sign In</StatusBadge>
              <h2 className="mt-2 text-xl font-bold text-[#101828]">
                Sign In to RentSure AI
              </h2>
            </div>
            <Lock className="h-5 w-5 text-[#64748B]" aria-hidden="true" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {apiError && (
              <AlertBanner tone="danger" title="Sign In Failed">
                {apiError}
              </AlertBanner>
            )}

            <FormField
              id="login-email"
              label="Email Address"
              required
              error={errors.email}
            >
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={INPUT_BASE_CLASS}
              />
            </FormField>

            <FormField
              id="login-password"
              label="Password"
              required
              error={errors.password}
            >
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${INPUT_BASE_CLASS} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#101828]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </FormField>

            <Button type="submit" loading={submitting} className="w-full">
              Sign In
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#64748B]">
            New to RentSure AI?{" "}
            <Link
              to="/register"
              state={location.state}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Create a customer account
            </Link>
          </p>
        </Card>
      </div>
    </MainLayout>
  );
}
