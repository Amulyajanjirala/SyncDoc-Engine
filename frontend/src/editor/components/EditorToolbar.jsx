import React from 'react';

const tools = [
  { label: 'Paragraph', action: editor => editor.chain().focus().setParagraph().run(), isActive: editor => editor.isActive('paragraph') },
  { label: 'H1', action: editor => editor.chain().focus().toggleHeading({ level: 1 }).run(), isActive: editor => editor.isActive('heading', { level: 1 }) },
  { label: 'H2', action: editor => editor.chain().focus().toggleHeading({ level: 2 }).run(), isActive: editor => editor.isActive('heading', { level: 2 }) },
  { label: 'H3', action: editor => editor.chain().focus().toggleHeading({ level: 3 }).run(), isActive: editor => editor.isActive('heading', { level: 3 }) },
];

export default function EditorToolbar({ editor }) {
  if (!editor) return null;

  const format = (label, command, active = false) => (
    <button
      type="button"
      className={active ? 'active' : ''}
      onClick={command}
      title={label}
      aria-label={label}
    >
      {label}
    </button>
  );

  return (
    <div className="syncdoc-editor-toolbar" role="toolbar" aria-label="Formatting toolbar">
      <div className="toolbar-group">
        {tools.map(tool => (
          <button
            type="button"
            key={tool.label}
            className={tool.isActive(editor) ? 'active' : ''}
            onClick={() => tool.action(editor)}
            title={tool.label}
          >
            {tool.label}
          </button>
        ))}
      </div>
      <div className="toolbar-separator" />
      <div className="toolbar-group">
        {format('B', () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'))}
        {format('I', () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'))}
        {format('U', () => editor.chain().focus().toggleUnderline().run(), editor.isActive('underline'))}
        {format('S', () => editor.chain().focus().toggleStrike().run(), editor.isActive('strike'))}
      </div>
      <div className="toolbar-separator" />
      <div className="toolbar-group">
        {format('Bullet list', () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList'))}
        {format('Numbered list', () => editor.chain().focus().toggleOrderedList().run(), editor.isActive('orderedList'))}
        {format('Code block', () => editor.chain().focus().toggleCodeBlock().run(), editor.isActive('codeBlock'))}
      </div>
      <div className="toolbar-separator" />
      <div className="toolbar-group">
        <button type="button" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insert table">Table</button>
        {editor.isActive('table') && (
          <>
            <button type="button" onClick={() => editor.chain().focus().addRowAfter().run()} title="Add table row">+ Row</button>
            <button type="button" onClick={() => editor.chain().focus().addColumnAfter().run()} title="Add table column">+ Col</button>
          </>
        )}
      </div>
      <div className="toolbar-separator" />
      <div className="toolbar-group">
        <button type="button" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo">Undo</button>
        <button type="button" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo">Redo</button>
      </div>
    </div>
  );
}
