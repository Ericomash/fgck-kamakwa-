
import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import AdminDashboard from './AdminDashboard';
import './AdminLogin.css';

function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function checkAdminSession() {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (mounted && data.session) {
          const isAdmin =
            data.session.user?.app_metadata?.role === 'admin';

          setAuthorized(isAdmin);

          if (!isAdmin) {
            await supabase.auth.signOut();
          }
        }
      } catch (error) {
        console.error('Admin session error:', error);
        if (mounted) setMessage('Unable to verify administrator session.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    checkAdminSession();

    return () => {
      mounted = false;
    };
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password
        });

      if (error) throw error;

      const isAdmin =
        data.user?.app_metadata?.role === 'admin';

      if (!isAdmin) {
        await supabase.auth.signOut();
        throw new Error(
          'Access denied. This account is not an authorized administrator.'
        );
      }

      setAuthorized(true);
    } catch (error) {
      setMessage(error.message || 'Administrator login failed.');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="admin-spinner"></div>
        <p>Verifying administrator access...</p>
      </div>
    );
  }

  if (authorized) {
    return <AdminDashboard />;
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">

        <div className="admin-brand">
          <img
            src="/images/kamakwa-worship-centre-logo.jpg"
            alt="FGCK Kamakwa Logo"
          />

          <p>FGCK NYERI LCA</p>
          <h1>KAMAKWA BRANCH</h1>

          <span>CHURCH ADMINISTRATION</span>
        </div>

        <div className="admin-form-section">

          <div className="admin-heading">
            <span>SECURE ADMINISTRATOR ACCESS</span>
            <h2>Administrator Login</h2>
            <p>
              Sign in to manage church activities,
              members and administration.
            </p>
          </div>

          {message && (
            <div className="admin-error" role="alert">
              {message}
            </div>
          )}

          <form onSubmit={handleLogin}>

            <label htmlFor="admin-email">
              Email Address
            </label>

            <input
              id="admin-email"
              type="email"
              placeholder="Enter administrator email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="username"
              required
            />

            <label htmlFor="admin-password">
              Password
            </label>

            <div className="admin-password-field">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <button
              className="admin-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? 'VERIFYING...' : 'SIGN IN TO ADMIN DASHBOARD'}
            </button>

          </form>

          <div className="admin-login-footer">
            <a href="/">← Return to Church Homepage</a>

            <p>
              Authorized administrators only.
              Your access is protected.
            </p>
          </div>

        </div>
      </section>
    </main>
  );
}

export default AdminLogin;
