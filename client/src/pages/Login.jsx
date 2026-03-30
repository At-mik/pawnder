import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const Login = () => {
  const { login, socialLogin, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/cross-paths';

  useEffect(() => {
    const notice = sessionStorage.getItem('pawnder_session_notice');
    if (notice) {
      setError(notice);
      sessionStorage.removeItem('pawnder_session_notice');
    }
  }, []);

  const submitLogin = async (payload) => {
    setError('');

    try {
      await login(payload);
      navigate(from, { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed.');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await submitLogin(form);
  };

  const handleDemoLogin = async () => {
    await submitLogin({ email: 'demo@pawnder.com', password: 'demo1234' });
  };

  const handleSocialLogin = async (provider) => {
    setError('');

    try {
      const preferredEmail = form.email?.trim().toLowerCase();
      const fallbackEmail = `${provider}.${Date.now()}@pawnder.social`;
      const email = preferredEmail || fallbackEmail;
      const name = form.email ? form.email.split('@')[0] : `${provider} guardian`;
      const tokenPrompt = window.prompt(
        `Enter your ${provider} token. In local development, leave blank for demo social login.`,
      );
      const providerToken = tokenPrompt?.trim()
        || (import.meta.env.DEV ? `mock_${provider}_${Date.now()}` : '');

      await socialLogin({
        provider,
        providerToken,
        email,
        name,
      });

      navigate(from, { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Social login failed.');
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-8">
      <div className="card-soft w-full p-6">
        <div className="mb-3 flex items-center gap-3">
          <img src="/pawnder-logo.png" alt="Pawnder logo" className="logo-glow h-12 w-12 rounded-xl" />
          <div>
            <h1 className="font-heading text-4xl font-bold gradient-text">Pawnder</h1>
            <p className="mt-1 text-xs text-slate-200">Premium pet passport social app</p>
          </div>
        </div>
        <p className="text-sm text-slate-200">Discover dogs you crossed paths with while walking.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <input
            type="email"
            required
            value={form.email}
            onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
            placeholder="Email"
            className="input-field"
          />

          <input
            type="password"
            required
            value={form.password}
            onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
            placeholder="Password"
            className="input-field"
          />

          {error && <p className="text-sm font-semibold text-red-300">{error}</p>}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>

          <button type="button" className="btn-secondary w-full" onClick={handleDemoLogin} disabled={loading}>
            Continue as demo
          </button>
        </form>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            className="btn-secondary w-full"
            onClick={() => handleSocialLogin('google')}
            disabled={loading}
          >
            Continue with Google
          </button>
          <button
            type="button"
            className="btn-secondary w-full"
            onClick={() => handleSocialLogin('facebook')}
            disabled={loading}
          >
            Continue with Facebook
          </button>
        </div>

        <p className="mt-3 rounded-2xl bg-white/10 px-3 py-2 text-xs text-slate-200">
          Demo account: <span className="font-semibold">demo@pawnder.com / demo1234</span>
        </p>

        <p className="mt-5 text-sm text-slate-200">
          New here?{' '}
          <Link to="/register" className="font-bold text-primary underline-offset-2 hover:underline">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
