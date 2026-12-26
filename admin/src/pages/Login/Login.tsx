import { useState } from "react";

import {
  ArrowUpRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { z } from "zod";

import { Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),

  password: z.string().min(1, "Enter your password.").max(128),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const navigate = useNavigate();

  const auth = useAuth();

  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),

    defaultValues: {
      email: "",
      password: "",
    },
  });

  if (auth.isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const submit = handleSubmit(async (values) => {
    try {
      await auth.login.mutateAsync(values);

      navigate("/", {
        replace: true,
      });
    } catch {
      // The mutation error is displayed below.
    }
  });

  return (
    <main className="login-page">
      <section className="login-artwork" aria-hidden="true">
        <div className="login-grid" />

        <div className="login-artwork-top">
          <span>MONOLITH / STUDIO</span>
          <span>FIG. 01</span>
        </div>

        <div className="login-artwork-center">
          <div className="monolith-sculpture">
            <div />
            <div />
            <div />
          </div>

          <h2>
            SPACE.
            <br />
            FORM.
            <br />
            SILENCE<span>.</span>
          </h2>
        </div>

        <div className="login-artwork-bottom">
          <span>ARCHITECTURE WITHOUT COMPROMISE</span>
          <span>2026</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-panel-header">
          <span className="brand-wordmark">
            MONOLITH<span>.</span>
          </span>

          <span className="technical-label">CONTENT STUDIO</span>
        </div>

        <div className="login-form-container">
          <div className="login-icon">
            <LockKeyhole size={22} />
          </div>

          <span className="technical-label">SECURE WORKSPACE / 01</span>

          <h1>Welcome back.</h1>

          <p className="muted-text">
            Sign in to manage your architectural portfolio and website.
          </p>

          <form className="login-form" onSubmit={submit} noValidate>
            <div className="form-field">
              <label htmlFor="email">Email address</label>

              <input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="admin@example.com"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />

              {errors.email && (
                <span className="field-error">{errors.email.message}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="password">Password</label>

              <div className="password-field">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={Boolean(errors.password)}
                  {...register("password")}
                />

                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((previous) => !previous)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {errors.password && (
                <span className="field-error">{errors.password.message}</span>
              )}
            </div>

            {auth.login.isError && (
              <div className="error-message" role="alert">
                {auth.login.error.message}
              </div>
            )}

            <button
              type="submit"
              className="button button-primary login-submit"
              disabled={auth.login.isPending}
            >
              {auth.login.isPending ? (
                <>
                  <LoaderCircle size={18} className="spinner" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowUpRight size={18} />
                </>
              )}
            </button>
          </form>

          <p className="login-security-note">Authorized administrators only.</p>
        </div>

        <footer className="login-footer">
          <span>MONOLITH © 2026</span>

          <a
            href={import.meta.env.VITE_WEBSITE_URL || "http://localhost:5173"}
            target="_blank"
            rel="noreferrer"
          >
            View website
            <ArrowUpRight size={13} />
          </a>
        </footer>
      </section>
    </main>
  );
}
