
import React, { useState } from 'react';
import { supabase } from './supabaseClient';
import './Auth.css';

export default function Auth({ onAuthSuccess }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();

      if (isRegistering) {
        if (password.length < 8) {
          throw new Error('Your password must have at least 8 characters.');
        }

        if (!fullName.trim()) {
          throw new Error('Please enter your full name.');
        }

        const { data, error: signUpError } =
          await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: { full_name: fullName.trim() }
            }
          });

        if (signUpError) throw signUpError;

        if (data.session) {
          onAuthSuccess?.();
        } else {
          setMessage(
            'Your registration was successful. Please check your email to verify your account.'
          );
        }
      } else {
        const { error: loginError } =
          await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password
          });

        if (loginError) throw loginError;

        onAuthSuccess?.();
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset() {
    setError('');
    setMessage('');

    if (!email.trim()) {
      setError('Please enter your email address first.');
      return;
    }

    setLoading(true);

    try {
      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(
          email.trim().toLowerCase(),
          {
            redirectTo: `${window.location.origin}/member`
          }
        );

      if (resetError) throw resetError;

      setMessage('Password recovery instructions have been sent to your email.');
    } catch (err) {
      setError(err.message || 'Unable to send recovery email.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="kamakwa-auth-page">
      <div className="kamakwa-auth-card">

        <section className="auth-brand-panel">
          <img
            src="/images/kamakwa-worship-centre-logo.jpg"
            alt="FGCK Kamakwa Church Logo"
            className="auth-church-logo"
          />

          <p className="auth-brand-small">WELCOME TO</p>
          <h1>FGCK KAMAKWA</h1>
          <h2>NYERI LCA</h2>

          <div className="auth-gold-line"></div>

          <p className="auth-brand-description">
            Growing together in faith, fellowship and service.
          </p>

          <p className="auth-scripture">
            "For we walk by faith, not by sight."
          </p>
          <span className="auth-scripture-reference">2 Corinthians 5:7</span>
        </section>

        <section className="auth-form-panel">
          <div className="auth-form-heading">
            <span className="auth-eyebrow">MEMBER PORTAL</span>

            <h2>
              {isRegistering ? 'Create Your Account' : 'Welcome Back'}
            </h2>

            <p>
              {isRegistering
                ? 'Join our church community through your member account.'
                : 'Sign in to access your church member account.'}
            </p>
          </div>

          {error && (
            <div className="auth-alert auth-alert-error" role="alert">
              {error}
            </div>
          )}

          {message && (
            <div className="auth-alert auth-alert-success" role="status">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="kamakwa-auth-form">
            {isRegistering && (
              <label className="auth-field">
                <span>Full Name</span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </label>
            )}

            <label className="auth-field">
              <span>Email Address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                autoComplete="email"
                required
              />
            </label>

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  minLength={isRegistering ? 8 : undefined}
                  required
                />

                <button
                  type="button"
                  className="auth-show-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            {!isRegistering && (
              <div className="auth-forgot-row">
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={loading}
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : isRegistering
                  ? 'CREATE MEMBER ACCOUNT'
                  : 'SIGN IN TO MEMBER PORTAL'}
            </button>
          </form>

          <div className="auth-register-row">
            {isRegistering
              ? 'Already have an account?'
              : "Don't have a member account?"}

            <button
              type="button"
              onClick={() => {
                setIsRegistering(!isRegistering);
                setError('');
                setMessage('');
              }}
            >
              {isRegistering ? 'Sign in' : 'Register here'}
            </button>
          </div>

          <a href="/" className="auth-home-link">
            ← Return to Church Homepage
          </a>

          <p className="auth-security-note">
            Your account is protected by secure authentication.
          </p>
        </section>
      </div>
    </main>
  );
}
