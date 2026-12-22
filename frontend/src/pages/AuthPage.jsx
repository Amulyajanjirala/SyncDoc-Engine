import React, { useState } from 'react';
import api from '../services/api';

export default function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const r = await api.post(`/auth/${mode}`, form);
      localStorage.setItem('syncdoc_token', r.data.token);
      onAuth(r.data.user);
    } catch (e) { setError(e.response?.data?.message || 'Unable to authenticate'); }
    finally { setBusy(false); }
  };
  return <main className="auth-shell">
    <section className="auth-brand"><div className="logo">S</div><h1>SyncDoc</h1><p>Write together. Think further.</p></section>
    <section className="auth-card"><h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
      <form onSubmit={submit}>
        {mode === 'register' && <label>Username<input value={form.username} onChange={e=>setForm({...form,username:e.target.value})} required/></label>}
        <label>Email<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required/></label>
        <label>Password<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} minLength={8} required/></label>
        {error && <div className="error">{error}</div>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      </form>
      <button className="text-button" onClick={()=>setMode(mode==='login'?'register':'login')}>{mode==='login'?'New to SyncDoc? Create account':'Already have an account? Sign in'}</button>
    </section>
  </main>;
}
