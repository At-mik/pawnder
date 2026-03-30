import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useMode } from '../context/ModeContext.jsx';
import { fetchMyGuardianProfile, updateMyGuardianProfile } from '../services/guardianService.js';

const SETTINGS_KEY = 'pawnder_settings';

const defaultSettings = {
  language: 'English',
  notifications: {
    matches: true,
    walks: true,
    messages: true,
  },
  privacy: {
    profileVisibility: 'private',
    locationVisible: true,
  },
};

const Toggle = ({ checked, onChange, label }) => (
  <label className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
    <span className="text-sm text-[var(--paw-text)]">{label}</span>
    <button
      type="button"
      onClick={onChange}
      className={`mode-fade rounded-full px-3 py-1 text-xs font-semibold ${
        checked ? 'bg-[var(--paw-accent)] text-[#061118]' : 'bg-white/10 text-[var(--paw-text)]'
      }`}
    >
      {checked ? 'On' : 'Off'}
    </button>
  </label>
);

const Settings = () => {
  const { user, logout } = useAuth();
  const { mode, setMode } = useMode();

  const [guardian, setGuardian] = useState(null);
  const [email, setEmail] = useState('');
  const [settings, setSettings] = useState(defaultSettings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadSettings = () => {
      const raw = localStorage.getItem(SETTINGS_KEY);

      if (!raw) {
        return;
      }

      try {
        const parsed = JSON.parse(raw);
        setSettings((previous) => ({
          ...previous,
          ...parsed,
          notifications: {
            ...previous.notifications,
            ...(parsed.notifications || {}),
          },
          privacy: {
            ...previous.privacy,
            ...(parsed.privacy || {}),
          },
        }));
      } catch (parseError) {
        localStorage.removeItem(SETTINGS_KEY);
      }
    };

    loadSettings();
  }, []);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    const loadGuardian = async () => {
      try {
        const response = await fetchMyGuardianProfile();
        setGuardian(response.guardian || null);
        setEmail(response.guardian?.email || user?.email || '');
      } catch (requestError) {
        setError('Something went wrong');
      }
    };

    loadGuardian();
  }, [user?.email]);

  const connectionStatus = useMemo(
    () => ({
      google: Boolean(guardian?.google_id),
      facebook: Boolean(guardian?.facebook_id),
    }),
    [guardian?.google_id, guardian?.facebook_id],
  );

  const saveEmail = async () => {
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const response = await updateMyGuardianProfile({ email });
      setGuardian(response.guardian || guardian);
      setMessage('Saved');
    } catch (requestError) {
      setError('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const toggleConnection = async (provider) => {
    if (!guardian) {
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    const field = provider === 'google' ? 'google_id' : 'facebook_id';
    const isConnected = connectionStatus[provider];

    if (isConnected) {
      return;
    }

    try {
      const response = await updateMyGuardianProfile({
        [field]: `${provider}_${Date.now()}`,
      });

      setGuardian(response.guardian || guardian);
      setMessage('Saved');
    } catch (requestError) {
      setError('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4 pb-4">
      <header className="card-soft flex items-center justify-between p-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-[var(--paw-text)]">Settings</h1>
          <p className="text-xs text-muted">Control account and app behavior</p>
        </div>
        <Link to="/profile" className="btn-secondary px-3 py-2 text-xs">
          Back
        </Link>
      </header>

      {message && (
        <p className="rounded-2xl border border-emerald-300/20 bg-emerald-500/15 px-3 py-2 text-sm font-semibold text-emerald-100">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-2xl border border-red-300/20 bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-100">
          {error}
        </p>
      )}

      <article className="card-soft space-y-3 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Account</h2>
        <div className="space-y-2">
          <label className="text-xs text-muted">Email</label>
          <div className="flex gap-2">
            <input
              className="input-field"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <button type="button" className="btn-primary whitespace-nowrap px-3 py-2 text-xs" onClick={saveEmail} disabled={saving}>
              Save
            </button>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted">Password</p>
          <p className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-[var(--paw-text)]">••••••••</p>
        </div>
      </article>

      <article className="card-soft space-y-3 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Connections</h2>
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
            <p className="text-sm text-[var(--paw-text)]">Google</p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">{connectionStatus.google ? 'Connected ✓' : 'Not connected'}</span>
              <button
                type="button"
                className="btn-secondary px-3 py-1 text-xs"
                onClick={() => toggleConnection('google')}
                disabled={saving || connectionStatus.google}
              >
                {connectionStatus.google ? 'Connected' : 'Connect'}
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
            <p className="text-sm text-[var(--paw-text)]">Facebook</p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">{connectionStatus.facebook ? 'Connected ✓' : 'Not connected'}</span>
              <button
                type="button"
                className="btn-secondary px-3 py-1 text-xs"
                onClick={() => toggleConnection('facebook')}
                disabled={saving || connectionStatus.facebook}
              >
                {connectionStatus.facebook ? 'Connected' : 'Connect'}
              </button>
            </div>
          </div>
        </div>
      </article>

      <article className="card-soft space-y-3 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Preferences</h2>
        <div className="space-y-2">
          <p className="text-xs text-muted">Mode</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={mode === 'guardian' ? 'btn-primary py-2 text-xs' : 'btn-secondary py-2 text-xs'}
              onClick={() => setMode('guardian')}
            >
              Guardian
            </button>
            <button
              type="button"
              className={mode === 'pet' ? 'btn-primary py-2 text-xs' : 'btn-secondary py-2 text-xs'}
              onClick={() => setMode('pet')}
            >
              Pet
            </button>
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-xs text-muted">Language</label>
          <select
            className="input-field"
            value={settings.language}
            onChange={(event) => setSettings((prev) => ({ ...prev, language: event.target.value }))}
          >
            <option>English</option>
            <option>Hindi</option>
            <option>Gujarati</option>
          </select>
        </div>
      </article>

      <article className="card-soft space-y-3 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Notifications</h2>
        <Toggle
          label="Matches"
          checked={settings.notifications.matches}
          onChange={() =>
            setSettings((prev) => ({
              ...prev,
              notifications: { ...prev.notifications, matches: !prev.notifications.matches },
            }))}
        />
        <Toggle
          label="Walk updates"
          checked={settings.notifications.walks}
          onChange={() =>
            setSettings((prev) => ({
              ...prev,
              notifications: { ...prev.notifications, walks: !prev.notifications.walks },
            }))}
        />
        <Toggle
          label="Messages"
          checked={settings.notifications.messages}
          onChange={() =>
            setSettings((prev) => ({
              ...prev,
              notifications: { ...prev.notifications, messages: !prev.notifications.messages },
            }))}
        />
      </article>

      <article className="card-soft space-y-3 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Privacy</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className={settings.privacy.profileVisibility === 'private' ? 'btn-primary py-2 text-xs' : 'btn-secondary py-2 text-xs'}
            onClick={() =>
              setSettings((prev) => ({
                ...prev,
                privacy: { ...prev.privacy, profileVisibility: 'private' },
              }))}
          >
            Private
          </button>
          <button
            type="button"
            className={settings.privacy.profileVisibility === 'public' ? 'btn-primary py-2 text-xs' : 'btn-secondary py-2 text-xs'}
            onClick={() =>
              setSettings((prev) => ({
                ...prev,
                privacy: { ...prev.privacy, profileVisibility: 'public' },
              }))}
          >
            Public
          </button>
        </div>
        <Toggle
          label="Location visibility"
          checked={settings.privacy.locationVisible}
          onChange={() =>
            setSettings((prev) => ({
              ...prev,
              privacy: { ...prev.privacy, locationVisible: !prev.privacy.locationVisible },
            }))}
        />
      </article>

      <article className="card-soft space-y-3 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Support</h2>
        <div className="grid grid-cols-3 gap-2">
          <a className="btn-secondary py-2 text-center text-xs" href="mailto:support@pawnder.app?subject=Pawnder%20Help">Help</a>
          <a className="btn-secondary py-2 text-center text-xs" href="mailto:support@pawnder.app?subject=Pawnder%20Report">Report</a>
          <a className="btn-secondary py-2 text-center text-xs" href="mailto:support@pawnder.app?subject=Pawnder%20Feedback">Feedback</a>
        </div>
      </article>

      <article className="card-soft space-y-3 border border-red-300/20 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-red-200">Danger Zone</h2>
        <button type="button" className="w-full rounded-2xl bg-red-500/20 px-4 py-3 text-sm font-semibold text-red-100" onClick={logout}>
          Logout
        </button>
        <button
          type="button"
          className="w-full rounded-2xl border border-red-300/30 bg-transparent px-4 py-3 text-sm font-semibold text-red-100"
          onClick={() => setError('Something went wrong')}
        >
          Delete Account
        </button>
      </article>
    </section>
  );
};

export default Settings;
