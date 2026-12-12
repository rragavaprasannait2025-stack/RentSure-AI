import { useState } from "react";
import { Eye, EyeOff, ShieldCheck, UserPlus } from "lucide-react";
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

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || "/vehicles";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = "Enter your full name (at least 2 characters).";
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/\d/.test(password)
    ) {
      nextErrors.password =
        "Password must be at least 8 characters and include a letter and number.";
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    setErrors(nextErrors);
    setApiError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        password,
      });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setApiError(
        extractApiError(err, "Unable to create account. Please try again.")
      );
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
              Create your RentSure AI account
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Book vehicles with verified availability, transparent pricing, and
              simulated demo checkout.
            </p>
          </div>
          <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
            New accounts are created with standard customer permissions.
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <StatusBadge tone="info">Customer Registration</StatusBadge>
              <h2 className="mt-2 text-xl font-bold text-[#101828]">
                Create Customer Account
              </h2>
            </div>
            <UserPlus className="h-5 w-5 text-[#64748B]" aria-hidden="true" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {apiError && (
              <AlertBanner tone="danger" title="Registration Failed">
                {apiError}
              </AlertBanner>
            )}

            <FormField
              id="register-name"
              label="Full Name"
              required
              error={errors.fullName}
            >
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Amina Patel"
                className={INPUT_BASE_CLASS}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="register-email"
                label="Email Address"
                required
                error={errors.email}
              >
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_BASE_CLASS}
                />
              </FormField>

              <FormField
                id="register-phone"
                label="Phone Number"
                hint="Optional"
              >
                <input
                  id="register-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 010 2400"
                  className={INPUT_BASE_CLASS}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="register-password"
                label="Password"
                required
                error={errors.password}
                hint="8+ chars with a letter and number."
              >
                <div className="relative">
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password"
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

              <FormField
                id="register-confirm"
                label="Confirm Password"
                required
                error={errors.confirmPassword}
              >
                <input
                  id="register-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className={INPUT_BASE_CLASS}
                />
              </FormField>
            </div>

            <Button type="submit" loading={submitting} className="w-full">
              Create Account
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#64748B]">
            Already have an account?{" "}
            <Link
              to="/login"
              state={location.state}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Sign in here
            </Link>
          </p>
        </Card>
      </div>
    </MainLayout>
  );
}
