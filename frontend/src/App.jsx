import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import api from './services/api';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import EditorPage from './pages/EditorPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('syncdoc_token');
    if (!token) return setLoading(false);
    api.get('/auth/me').then(r => setUser(r.data)).catch(() => localStorage.removeItem('syncdoc_token')).finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="loading-screen">Loading SyncDoc...</div>;
  return <Routes>
    <Route path="/auth" element={user ? <Navigate to="/" /> : <AuthPage onAuth={setUser}/>} />
    <Route path="/" element={user ? <Dashboard user={user} onLogout={() => { localStorage.removeItem('syncdoc_token'); setUser(null); }} /> : <Navigate to="/auth"/>} />
    <Route path="/documents/:id" element={user ? <EditorPage user={user}/> : <Navigate to="/auth"/>} />
  </Routes>;
}
