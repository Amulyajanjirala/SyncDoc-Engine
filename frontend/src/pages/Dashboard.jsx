import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Dashboard({ user, onLogout }) {
  const [docs, setDocs] = useState([]), [query, setQuery] = useState(''), [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const load = () => api.get('/documents').then(r=>setDocs(r.data));
  useEffect(() => {
    load();
  }, []);
  const filtered = useMemo(()=>docs.filter(d=>d.title.toLowerName?.toLowerCase().includes(query.toLowerCase()) || d.title.toLowerCase().includes(query.toLowerCase())), [docs,query]);
  async function create() { setBusy(true); try { const r=await api.post('/documents',{title:'Untitled document'}); navigate(`/documents/${r.data._id}`); } finally {setBusy(false);} }
  async function remove(e,id) { e.stopPropagation(); if(confirm('Delete this document?')) { await api.delete(`/documents/${id}`); load(); } }
  async function rename(e,id,title) { e.stopPropagation(); const next=prompt('Document title',title); if(next?.trim()) { await api.put(`/documents/${id}`,{title:next.trim()}); load(); } }
  return <main className="dashboard">
    <aside><div className="logo">S</div><nav><b>Documents</b></nav><button className="logout" onClick={onLogout}>Log out</button></aside>
    <section className="workspace">
      <header><div><span>Workspace</span><h1>Good {new Date().getHours()<12?'morning':new Date().getHours()<18?'afternoon':'evening'}, {user.username}</h1></div><button className="primary" onClick={create} disabled={busy}>+ New document</button></header>
      <div className="search"><input placeholder="Search documents" value={query} onChange={e=>setQuery(e.target.value)}/></div>
      <h2>Recent documents</h2>
      <div className="doc-grid">
        {filtered.map(doc=><article className="doc-card" key={doc._id} onClick={()=>navigate(`/documents/${doc._id}`)}>
          <div className="doc-icon">≡</div><h3>{doc.title}</h3><p>Edited {new Date(doc.updatedAt).toLocaleDateString()}</p>
          <div className="card-actions"><button onClick={e=>rename(e,doc._id,doc.title)}>Rename</button><button onClick={e=>remove(e,doc._id)}>Delete</button></div>
        </article>)}
        {!filtered.length && <div className="empty">No documents found. Create your first one.</div>}
      </div>
    </section>
  </main>;
}
