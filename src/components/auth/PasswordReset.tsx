import React, { useState } from 'react';

export const PasswordReset: React.FC = () => {
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (token && password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(token ? '/api/auth/password-reset/confirm' : '/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(token ? { token, password } : { email }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to process this request.');
      setMessage(token ? 'Your password has been changed. You can now sign in.' : 'If the account exists, reset instructions will be sent.');
      if (token) {
        setPassword('');
        setConfirmation('');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to process this request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-[70vh] flex items-center justify-center p-4 bg-[#FAF9F5]">
      <section className="w-full max-w-md bg-white rounded-3xl border border-gray-200 shadow-xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#15803D]">AMAL ACCOUNT SECURITY</p>
          <h1 className="text-2xl font-black text-[#08261B]">{token ? 'Create a new password' : 'Reset your password'}</h1>
          <p className="text-sm text-gray-600">{token ? 'Choose a new password with at least 12 characters.' : 'Enter the email address associated with your AMAL account.'}</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {!token ? (
            <label className="block space-y-1">
              <span className="text-xs font-bold text-gray-700">Email address</span>
              <input type="email" required maxLength={255} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-300" />
            </label>
          ) : (
            <>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-gray-700">New password</span>
                <input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-300" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-gray-700">Confirm new password</span>
                <input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-300" />
              </label>
            </>
          )}
          {error && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded-xl p-3">{error}</p>}
          {message && <p role="status" className="text-sm text-emerald-800 bg-emerald-50 rounded-xl p-3">{message}</p>}
          <button type="submit" disabled={busy} className="w-full py-3 rounded-xl bg-[#08261B] text-white font-bold disabled:opacity-50">
            {busy ? 'Please wait…' : token ? 'Change password' : 'Send reset instructions'}
          </button>
        </form>
        <a href="/" className="block text-center text-sm font-bold text-[#15803D] underline">Return to AMAL sign in</a>
      </section>
    </main>
  );
};
