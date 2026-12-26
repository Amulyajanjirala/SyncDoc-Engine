import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import DocumentCanvas from '../editor/components/DocumentCanvas';
import EditorToolbar from '../editor/components/EditorToolbar';
import AIAssistant from '../editor/components/AIAssistant';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import '../editor/editor.css';

export default function DocumentEditorPage({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [document, setDocument] = useState(null);
  const [editor, setEditor] = useState(null);
  const [saveStatus, setSaveStatus] = useState('Saved');
  const [loadError, setLoadError] = useState('');
  const [provider, setProvider] = useState(null);
  const [activeUsers, setActiveUsers] = useState(1);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const ydocRef = useRef(new Y.Doc());
  const collabUserRef = useRef({
    username: user?.username || 'Anonymous',
    color: `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`,
  });
  const contentRef = useRef('');
  const titleRef = useRef('');
  const saveTimer = useRef(null);

  useEffect(() => {
    let active = true;
    api.get(`/documents/${id}`)
      .then(response => {
        if (!active) return;
        setDocument(response.data);
        contentRef.current = response.data.content || '';
        titleRef.current = response.data.title || 'Untitled document';
      })
      .catch(error => {
        if (active) setLoadError(error.response?.data?.message || 'Unable to load this document.');
      });
    return () => { active = false; };
  }, [id]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  useEffect(() => {
    if (!document) return undefined;
    const token = localStorage.getItem('syncdoc_token');
    const wsUrl = (import.meta.env.VITE_WS_URL || 'ws://localhost:5000').replace(/\/$/, '');
    const nextProvider = new WebsocketProvider(wsUrl, id, ydocRef.current, {
      params: { token: token || '' },
    });
    nextProvider.awareness.setLocalStateField('user', collabUserRef.current);

    const updatePresence = () => setActiveUsers(nextProvider.awareness.states.size);
    const updateStatus = event => setConnectionStatus(event.status);
    nextProvider.awareness.on('update', updatePresence);
    nextProvider.on('status', updateStatus);
    updatePresence();
    setProvider(nextProvider);

    return () => {
      nextProvider.awareness.off('update', updatePresence);
      nextProvider.off('status', updateStatus);
      nextProvider.destroy();
    };
  }, [document?._id, id]);

  const save = useCallback(async (title, content) => {
    setSaveStatus('Saving...');
    try {
      await api.put(`/documents/${id}`, { title, content });
      setSaveStatus('Saved');
    } catch {
      setSaveStatus('Save failed');
    }
  }, [id]);

  const scheduleSave = useCallback((title = titleRef.current, content = contentRef.current) => {
    clearTimeout(saveTimer.current);
    setSaveStatus('Unsaved changes');
    saveTimer.current = setTimeout(() => save(title, content), 850);
  }, [save]);

  function handleEditorReady(nextEditor) {
    setEditor(nextEditor);
  }

  function handleContentChange(content) {
    contentRef.current = content;
    scheduleSave(titleRef.current, content);
  }

  function handleTitleChange(event) {
    const title = event.target.value;
    titleRef.current = title;
    setDocument(current => ({ ...current, title }));
    scheduleSave(title, contentRef.current);
  }

  if (loadError) {
    return (
      <main className="syncdoc-editor-load-error">
        <h1>Document unavailable</h1>
        <p>{loadError}</p>
        <button onClick={() => navigate('/')}>Back to documents</button>
      </main>
    );
  }

  if (!document) return <div className="syncdoc-editor-loading">Loading document...</div>;

  return (
    <main className="syncdoc-editor">
      <header className="syncdoc-editor-header">
        <button className="syncdoc-editor-back" type="button" onClick={() => navigate('/')} aria-label="Back to documents">←</button>
        <input
          className="syncdoc-document-title"
          value={document.title}
          onChange={handleTitleChange}
          onBlur={() => save(titleRef.current, contentRef.current)}
          aria-label="Document title"
        />
        <div className={`syncdoc-save-status ${saveStatus === 'Save failed' ? 'failed' : ''}`}>
          <span className="status-dot" />
          {saveStatus}
        </div>
        <div className="syncdoc-collaboration-status" title={`WebSocket ${connectionStatus}`}>
          <span>{activeUsers} active</span>
          <span className={`connection-dot ${connectionStatus}`} />
        </div>
      </header>

      <div className="syncdoc-editor-shell">
        <EditorToolbar editor={editor} />
        <div className="syncdoc-editor-content">
          <div className="syncdoc-document-scroll">
            <div className="syncdoc-document-page">
              <DocumentCanvas
                content={document.content}
                onChange={handleContentChange}
                onEditorReady={handleEditorReady}
                ydoc={ydocRef.current}
                provider={provider}
                user={collabUserRef.current}
              />
            </div>
          </div>
          <AIAssistant
            documentId={id}
            getDocumentText={() => editor?.getText() || contentRef.current.replace(/<[^>]*>/g, ' ')}
          />
        </div>
      </div>
    </main>
  );
}
