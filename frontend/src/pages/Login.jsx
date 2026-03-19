import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userAPI } from '../api/apiClient';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = isSignUp
        ? await userAPI.register(email, password, fullName)
        : await userAPI.login(email, password);

      localStorage.setItem('user', JSON.stringify(response.data));
      localStorage.setItem('userId', response.data.id);
      navigate(response.data.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.message
        || (err.code === 'ERR_NETWORK' ? 'Backend is offline. Start the Spring server on localhost:8080.' : 'Unable to authenticate.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-hero">
        <div className="brand-chip">Meet Fusion</div>
        <h1>One workspace that feels familiar to Meet, Teams, and Zoom users.</h1>
        <p>
          Premium meeting experiences, host-level controls, a command center for super admins,
          and a more polished collaboration surface than the starter project had.
        </p>

        <div className="hero-points">
          <div className="hero-point">
            <strong>Professional layouts</strong>
            <span>Boardroom dashboards, live room stage views, and executive-grade data cards.</span>
          </div>
          <div className="hero-point">
            <strong>Super admin console</strong>
            <span>Manage users, roles, microphones, video permissions, sharing, and meeting controls.</span>
          </div>
          <div className="hero-point">
            <strong>Seeded admin access</strong>
            <span>`superadmin@meetfusion.local` / `Admin@123`</span>
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <p className="eyebrow">{isSignUp ? 'Create account' : 'Welcome back'}</p>
        <h2 className="panel-title mt-2">
          {isSignUp ? 'Set up your collaboration identity' : 'Enter your workspace'}
        </h2>
        <p className="panel-subtitle mt-2">
          {isSignUp
            ? 'Join the platform as a host, presenter, or participant.'
            : 'Sign in to continue into your meetings and admin controls.'}
        </p>

        {error ? <div className="alert-error mt-5">{error}</div> : null}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {isSignUp ? (
            <div>
              <label className="field-label" htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                className="input-field"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Riya Narayan"
                required
              />
            </div>
          ) : null}

          <div>
            <label className="field-label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="input-field"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@company.com"
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input-field"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="primary-action w-full justify-center" disabled={loading}>
            {loading ? 'Please wait...' : isSignUp ? 'Create workspace account' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-sm text-slate-400">
          <span>{isSignUp ? 'Already have an account?' : 'Need a new account?'}</span>
          <button type="button" className="text-cyan-300 transition hover:text-white" onClick={() => setIsSignUp((value) => !value)}>
            {isSignUp ? 'Sign in instead' : 'Register now'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
