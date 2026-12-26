import React from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';

export default function DocumentCanvas({ content, onChange, onEditorReady, ydoc, provider, user }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ history: false }),
      Underline,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Collaboration.configure({ document: ydoc }),
      ...(provider ? [CollaborationCursor.configure({
        provider,
        user: { name: user?.username || 'Anonymous', color: user?.color || '#6862ff' },
      })] : []),
    ],
    onUpdate: ({ editor: updatedEditor }) => onChange(updatedEditor.getHTML()),
  }, [provider]);

  React.useEffect(() => {
    onEditorReady(editor);
  }, [editor, onEditorReady]);

  React.useEffect(() => {
    if (!editor || !provider) return undefined;
    const initializeEmptyDocument = isSynced => {
      if (isSynced && ydoc.getXmlFragment('default').length === 0) {
        editor.commands.setContent(content || '<p></p>');
      }
    };
    provider.on('sync', initializeEmptyDocument);
    if (provider.synced) initializeEmptyDocument(true);
    return () => provider.off('sync', initializeEmptyDocument);
  }, [editor, provider, ydoc, content]);

  return <EditorContent editor={editor} className="syncdoc-document-editor" />;
}
