
import React, { useState } from 'react';
import { supabase } from './supabaseClient';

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
          throw new Error('Password must contain at least 8 characters.');
        }

        if (!fullName.trim()) {
          throw new Error('Please enter your full name.');
        }

        const { data, error: signUpError } =
          await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: {
                full_name: fullName.trim()
              }
            }
          });

        if (signUpError) throw signUpError;

        if (data.session) {
          onAuthSuccess?.();
        } else {
          setMessage(
            'Registration successful. Please check your email to verify your account.'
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
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset() {
    setError('');
    setMessage('');

    if (!email.trim()) {
      setError('Enter your email address first.');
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

      setMessage(
        'Password recovery instructions have been sent to your email.'
      );
    } catch (err) {
      setError(err.message || 'Unable to send recovery email.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>FGCK Kamakwa</h1>

        <h2>
          {isRegistering ? 'Create Member Account' : 'Member Login'}
        </h2>

        <p>
          {isRegistering
            ? 'Register to become part of our church community.'
            : 'Welcome back. Sign in to access your member portal.'}
        </p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="auth-message" role="status">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isRegistering && (
            <label>
              Full Name

              <input
                type="text"
                value={fullName}
                onChange={(event) =>
                  setFullName(event.target.value)
                }
                placeholder="Enter your full name"
                autoComplete="name"
                required
              />
            </label>
          )}

          <label>
            Email Address

            <input
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="Enter your email"
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password

            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="Enter your password"
              autoComplete={
                isRegistering ? 'new-password' : 'current-password'
              }
              minLength={isRegistering ? 8 : undefined}
              required
            />
          </label>

          <label className="auth-show-password">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) =>
                setShowPassword(event.target.checked)
              }
            />
            Show password
          </label>

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : isRegistering
                ? 'Create Account'
                : 'Login'}
          </button>
        </form>

        {!isRegistering && (
          <button
            type="button"
            className="auth-link"
            onClick={handlePasswordReset}
            disabled={loading}
          >
            Forgot Password?
          </button>
        )}

        <div className="auth-switch">
          {isRegistering
            ? 'Already have an account?'
            : "Don't have an account?"}

          <button
            type="button"
            className="auth-link"
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError('');
              setMessage('');
            }}
          >
            {isRegistering ? 'Login' : 'Register'}
          </button>
        </div>

        <a href="/" className="auth-home">
          Return to Church Homepage
        </a>
      </section>
    </main>
  );
}
