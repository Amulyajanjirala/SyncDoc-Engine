import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Underline from '@tiptap/extension-underline';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import api from '../services/api';

export default function EditorPage({ user }) {
  const { id } = useParams(), navigate = useNavigate();
  const [doc, setDoc] = useState(null), [provider, setProvider] = useState(null), [aiOpen, setAiOpen] = useState(true);
  const [activeUsers, setActiveUsers] = useState(1);
  const [messages, setMessages] = useState([]), [question, setQuestion] = useState(''), [aiBusy, setAiBusy] = useState(false), [saveState,setSaveState]=useState('Saved');
  const ydoc = useRef(new Y.Doc()).current;
  useEffect(() => {
    api.get(`/documents/${id}`).then(r=>setDoc(r.data)).catch(()=>navigate('/'));
  }, [id]);
  useEffect(() => {
    if (!doc) return;
    const token = localStorage.getItem('syncdoc_token');
    const wsUrl = (import.meta.env.VITE_WS_URL || 'ws://localhost:5000').replace(/\/$/, '');
    const p = new WebsocketProvider(wsUrl, id, ydoc, { params: { token } });
    p.awareness.setLocalStateField('user', { name: user.username, color: '#' + Math.floor(Math.random()*0xffffff).toString(16).padStart(6,'0') });
    const updatePresence = () => setActiveUsers(p.awareness.states.size);
    p.awareness.on('update', updatePresence);
    updatePresence();
    setProvider(p);
    p.on('status', e => setSaveState(e.status === 'connected' ? 'Live' : 'Reconnecting'));
    return () => { p.awareness.off('update', updatePresence); p.destroy(); };
  }, [doc]);

  const editor = useEditor({
    extensions: provider ? [
      StarterKit.configure({ history:false }),
      Underline,
      Table.configure({ resizable:true }), TableRow, TableHeader, TableCell,
      Collaboration.configure({ document: ydoc }),
      CollaborationCursor.configure({ provider, user:{name:user.username,color:'#'+Math.floor(Math.random()*0xffffff).toString(16).padStart(6,'0')} })
    ] : [],
    onCreate: ({ editor }) => {
      if (ydoc.getXmlFragment('default').length === 0 && doc?.content) editor.commands.setContent(doc.content);
    },
    onUpdate: () => {
      setSaveState('Saving...');
      clearTimeout(window.syncdocSave);
      window.syncdocSave=setTimeout(async()=>{ try { await api.put(`/documents/${id}`,{content:editor?.getHTML()}); setSaveState('Saved'); } catch {setSaveState('Save failed');}},900);
    }
  }, [provider]);

  async function ask(e) { e.preventDefault(); if(!question.trim()) return; const text=question; setQuestion(''); setMessages(m=>[...m,{role:'user',text}]); setAiBusy(true);
    try { const r=await api.post('/ai/chat',{message:text,documentId:id,documentText:editor?.getText()||''}); setMessages(m=>[...m,{role:'assistant',text:r.data.reply||''}]); }
    catch(e){setMessages(m=>[...m,{role:'assistant',text:e.response?.data?.message||'AI request failed'}]);} finally{setAiBusy(false);}
  }
  async function aiAction(action) {
    const prompts={summarize:'Summarize the current document clearly.',grammar:'Correct grammar and spelling in the current document while preserving meaning.',rewrite:'Suggest an improved rewrite of the current document.',generate:'Suggest useful content to add to the current document.'};
    setQuestion(prompts[action]); setTimeout(()=>document.querySelector('.ai-form')?.requestSubmit(),0);
  }
  function exportPdf(){ import('html2pdf.js').then(({default:html2pdf})=>html2pdf().set({filename:`${doc.title}.pdf`,margin:10}).from(editor?.getHTML()).save()); }
  function exportHtml(){ const blob=new Blob([`<!doctype html><title>${doc.title}</title>${editor?.getHTML()||''}`],{type:'text/html'}); const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${doc.title}.html`;a.click(); }
  if(!doc) return <div className="loading-screen">Loading document...</div>;
  return <main className="editor-shell">
    <header className="editor-header"><button className="back" onClick={()=>navigate('/')}>←</button><input value={doc.title} onChange={e=>setDoc({...doc,title:e.target.value})} onBlur={()=>api.put(`/documents/${id}`,{title:doc.title})}/><span className="active-users">{activeUsers} active</span><span className={`save-state ${saveState==='Save failed'?'failed':''}`}>{saveState}</span><button onClick={exportHtml}>Export HTML</button><button onClick={exportPdf}>Export PDF</button><button onClick={()=>setAiOpen(!aiOpen)}>AI Assistant</button></header>
    <div className="editor-layout">
      <section className="document-area">
        {editor && <div className="toolbar">
          <button onClick={()=>editor.chain().focus().toggleBold().run()} className={editor.isActive('bold')?'active':''}><b>B</b></button>
          <button onClick={()=>editor.chain().focus().toggleItalic().run()}><i>I</i></button>
          <button onClick={()=>editor.chain().focus().toggleUnderline().run()}><u>U</u></button>
          <button onClick={()=>editor.chain().focus().toggleHeading({level:1}).run()}>H1</button>
          <button onClick={()=>editor.chain().focus().toggleHeading({level:2}).run()}>H2</button>
          <button onClick={()=>editor.chain().focus().toggleBulletList().run()}>• List</button>
          <button onClick={()=>editor.chain().focus().toggleOrderedList().run()}>1. List</button>
          <button onClick={()=>editor.chain().focus().toggleCodeBlock().run()}>&lt;/&gt;</button>
          <button onClick={()=>editor.chain().focus().insertTable({rows:3,cols:3,withHeaderRow:true}).run()}>Table</button>
          <button onClick={()=>editor.chain().focus().undo().run()}>Undo</button><button onClick={()=>editor.chain().focus().redo().run()}>Redo</button>
        </div>}
        <div className="page"><EditorContent editor={editor}/></div>
      </section>
      {aiOpen && <aside className="ai-panel"><div className="ai-head"><h3>AI Assistant</h3><button onClick={()=>setAiOpen(false)}>×</button></div>
        <div className="ai-actions"><button onClick={()=>aiAction('summarize')}>Summarize</button><button onClick={()=>aiAction('grammar')}>Fix grammar</button><button onClick={()=>aiAction('rewrite')}>Improve</button><button onClick={()=>aiAction('generate')}>Generate ideas</button></div>
        <div className="chat">{messages.map((m,i)=><div key={i} className={`message ${m.role}`}>{m.text}</div>)}{aiBusy&&<div className="message assistant">Thinking...</div>}</div>
        <form className="ai-form" onSubmit={ask}><textarea value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ask about this document..."/><button>Send</button></form>
      </aside>}
    </div>
  </main>;
}
