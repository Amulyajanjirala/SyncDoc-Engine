import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import api from './services/api';
import AuthPage from './pages/AuthPage';
import DashboardRedesign from './pages/DashboardRedesign';
import DocumentEditorPage from './pages/DocumentEditorPage';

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
    <Route path="/" element={user ? <DashboardRedesign user={user} onLogout={() => { localStorage.removeItem('syncdoc_token'); setUser(null); }} /> : <Navigate to="/auth"/>} />
    <Route path="/documents/:id" element={user ? <DocumentEditorPage user={user}/> : <Navigate to="/auth"/>} />
  </Routes>;
}
