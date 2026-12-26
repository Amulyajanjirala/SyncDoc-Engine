import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import '../dashboard.css';

const Icon = ({ name, size = 20 }) => {
  const paths = {
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    grid: <><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></>,
    list: <><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
};

export default function DashboardRedesign({ user, onLogout }) {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [query, setQuery] = useState('');
  const [view, setView] = useState('grid');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/documents');
      setDocuments(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredDocuments = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return documents;
    return documents.filter(document => document.title?.toLowerCase().includes(search));
  }, [documents, query]);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  async function createDocument() {
    setBusy(true);
    setError('');
    try {
      const response = await api.post('/documents', { title: 'Untitled document' });
      navigate(`/documents/${response.data._id}`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create document.');
    } finally {
      setBusy(false);
    }
  }

  async function renameDocument(event, document) {
    event.stopPropagation();
    const title = window.prompt('Document title', document.title);
    if (!title?.trim() || title.trim() === document.title) return;
    try {
      await api.put(`/documents/${document._id}`, { title: title.trim() });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to rename document.');
    }
  }

  async function deleteDocument(event, document) {
    event.stopPropagation();
    if (!window.confirm(`Delete "${document.title}"?`)) return;
    try {
      await api.delete(`/documents/${document._id}`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete document.');
    }
  }

  const initials = user?.username?.slice(0, 2).toUpperCase() || 'SD';

  return (
    <main className="syncdoc-dashboard">
      <aside className="syncdoc-sidebar">
        <div className="syncdoc-brand"><div className="syncdoc-brand-mark">S</div><span>SyncDoc</span></div>
        <nav className="syncdoc-nav" aria-label="Main navigation">
          <button className="active"><Icon name="file" />Documents</button>
        </nav>
        <div className="syncdoc-sidebar-bottom">
          <div className="syncdoc-user">
            <div className="syncdoc-avatar">{initials}</div>
            <div><strong>{user?.username || 'User'}</strong><small>{user?.email || ''}</small></div>
          </div>
          <button className="syncdoc-logout" onClick={onLogout}><Icon name="logout" />Log out</button>
        </div>
      </aside>

      <section className="syncdoc-workspace">
        <header className="syncdoc-header">
          <div>
            <p>Workspace</p>
            <h1>{greeting()}, {user?.username || 'there'}.</h1>
          </div>
          <button className="syncdoc-create" onClick={createDocument} disabled={busy}>
            <Icon name="plus" />{busy ? 'Creating...' : 'New document'}
          </button>
        </header>

        {error && <div className="syncdoc-error" role="alert">{error}</div>}

        <section className="syncdoc-toolbar" aria-label="Document controls">
          <label className="syncdoc-search">
            <Icon name="search" size={18} />
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search documents" />
          </label>
          <div className="syncdoc-view-toggle" aria-label="Document view">
            <button className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')} aria-label="Grid view"><Icon name="grid" size={18} /></button>
            <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')} aria-label="List view"><Icon name="list" size={18} /></button>
          </div>
        </section>

        <section className="syncdoc-documents">
          <div className="syncdoc-section-heading">
            <h2>{query ? 'Search results' : 'Recent documents'}</h2>
            <span>{filteredDocuments.length} {filteredDocuments.length === 1 ? 'document' : 'documents'}</span>
          </div>

          {loading ? (
            <div className="syncdoc-loading">Loading documents...</div>
          ) : filteredDocuments.length ? (
            <div className={view === 'grid' ? 'syncdoc-doc-grid' : 'syncdoc-doc-list'}>
              {filteredDocuments.map(document => (
                <article className="syncdoc-doc-card" key={document._id} onClick={() => navigate(`/documents/${document._id}`)}>
                  <div className="syncdoc-doc-preview"><Icon name="file" size={30} /></div>
                  <div className="syncdoc-doc-info">
                    <h3>{document.title || 'Untitled document'}</h3>
                    <p>Edited {document.updatedAt ? new Date(document.updatedAt).toLocaleDateString() : 'recently'}</p>
                  </div>
                  <div className="syncdoc-card-actions">
                    <button onClick={event => renameDocument(event, document)} title="Rename"><Icon name="more" size={18} /></button>
                    <button className="syncdoc-delete" onClick={event => deleteDocument(event, document)}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="syncdoc-empty">
              <div><Icon name="file" size={34} /></div>
              <h3>{query ? 'No matching documents' : 'Create your first document'}</h3>
              <p>{query ? 'Try a different search term.' : 'Start a document and invite collaborators from the editor.'}</p>
              {!query && <button className="syncdoc-create" onClick={createDocument}><Icon name="plus" />New document</button>}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
