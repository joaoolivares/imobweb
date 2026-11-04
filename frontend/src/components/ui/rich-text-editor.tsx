'use client';

import { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Code2, Eraser, Heading2, Heading3, Highlighter,
  Italic, Link2, List, ListOrdered, Quote, Redo2, Strikethrough, Underline as UnderlineIcon, Undo2,
} from 'lucide-react';

interface RichTextEditorProps {
  id: string;
  value: string;
  onChange: (html: string) => void;
  maxLength: number;
  compact?: boolean;
  placeholder?: string;
}

const EMPTY_DOC = /^(<p>(<br\s*\/?>)?<\/p>)?$/;

function ToolButton({ label, active, disabled, onClick, children }: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={event => event.preventDefault()}
      onClick={onClick}
      className={`grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-40 ${active ? 'bg-primary/10 text-primary' : ''}`}
    >
      {children}
    </button>
  );
}

export function RichTextEditor({ id, value, onChange, maxLength, compact = false, placeholder }: RichTextEditorProps) {
  const [sourceMode, setSourceMode] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' } },
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
    ],
    content: value,
    editorProps: {
      attributes: {
        id,
        class: 'rich-editor-content min-h-[84px] px-3 py-2 text-sm outline-none',
        'data-placeholder': placeholder ?? '',
      },
    },
    onUpdate: ({ editor: current }) => {
      const html = current.getHTML();
      onChange(EMPTY_DOC.test(html) ? '' : html);
    },
  });

  // Keep the editor in sync when the value is replaced externally (load, save, discard).
  useEffect(() => {
    if (!editor || sourceMode) return;
    const current = editor.getHTML();
    const normalized = EMPTY_DOC.test(current) ? '' : current;
    if (normalized !== value) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value, sourceMode]);

  if (!editor) return <div className="min-h-[120px] rounded-lg border border-border bg-muted/40" />;

  const setLink = () => {
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Endereço do link (https://...)', previous ?? 'https://');
    if (url === null) return;
    if (!url.trim()) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const currentColor = (editor.getAttributes('textStyle').color as string | undefined) ?? '#000000';
  const currentHighlight = (editor.getAttributes('highlight').color as string | undefined) ?? '#fff3a3';
  const separator = <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card focus-within:ring-2 focus-within:ring-primary/20">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/50 p-1">
        <ToolButton label="Desfazer" disabled={sourceMode || !editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 className="size-4" /></ToolButton>
        <ToolButton label="Refazer" disabled={sourceMode || !editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 className="size-4" /></ToolButton>
        {separator}
        <ToolButton label="Negrito" active={editor.isActive('bold')} disabled={sourceMode} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="size-4" /></ToolButton>
        <ToolButton label="Itálico" active={editor.isActive('italic')} disabled={sourceMode} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="size-4" /></ToolButton>
        <ToolButton label="Sublinhado" active={editor.isActive('underline')} disabled={sourceMode} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="size-4" /></ToolButton>
        <ToolButton label="Tachado" active={editor.isActive('strike')} disabled={sourceMode} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough className="size-4" /></ToolButton>
        {separator}
        <label title="Cor do texto" className={`grid size-8 cursor-pointer place-items-center rounded-md hover:bg-muted ${sourceMode ? 'pointer-events-none opacity-40' : ''}`}>
          <span className="text-sm font-bold leading-none" style={{ color: currentColor }}>A</span>
          <span className="-mt-0.5 block h-0.5 w-4 rounded" style={{ backgroundColor: currentColor }} />
          <input type="color" aria-label="Cor do texto" className="sr-only" value={currentColor} onChange={event => editor.chain().focus().setColor(event.target.value).run()} />
        </label>
        <label title="Cor de destaque" className={`grid size-8 cursor-pointer place-items-center rounded-md hover:bg-muted ${sourceMode ? 'pointer-events-none opacity-40' : ''}`}>
          <Highlighter className="size-4 text-muted-foreground" style={{ color: currentHighlight }} />
          <input type="color" aria-label="Cor de destaque" className="sr-only" value={currentHighlight} onChange={event => editor.chain().focus().setHighlight({ color: event.target.value }).run()} />
        </label>
        {!compact && (
          <>
            {separator}
            <ToolButton label="Título" active={editor.isActive('heading', { level: 2 })} disabled={sourceMode} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 className="size-4" /></ToolButton>
            <ToolButton label="Subtítulo" active={editor.isActive('heading', { level: 3 })} disabled={sourceMode} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 className="size-4" /></ToolButton>
            <ToolButton label="Lista com marcadores" active={editor.isActive('bulletList')} disabled={sourceMode} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="size-4" /></ToolButton>
            <ToolButton label="Lista numerada" active={editor.isActive('orderedList')} disabled={sourceMode} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="size-4" /></ToolButton>
            <ToolButton label="Citação" active={editor.isActive('blockquote')} disabled={sourceMode} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="size-4" /></ToolButton>
          </>
        )}
        {separator}
        <ToolButton label="Alinhar à esquerda" active={editor.isActive({ textAlign: 'left' })} disabled={sourceMode} onClick={() => editor.chain().focus().setTextAlign('left').run()}><AlignLeft className="size-4" /></ToolButton>
        <ToolButton label="Centralizar" active={editor.isActive({ textAlign: 'center' })} disabled={sourceMode} onClick={() => editor.chain().focus().setTextAlign('center').run()}><AlignCenter className="size-4" /></ToolButton>
        <ToolButton label="Alinhar à direita" active={editor.isActive({ textAlign: 'right' })} disabled={sourceMode} onClick={() => editor.chain().focus().setTextAlign('right').run()}><AlignRight className="size-4" /></ToolButton>
        <ToolButton label="Justificar" active={editor.isActive({ textAlign: 'justify' })} disabled={sourceMode} onClick={() => editor.chain().focus().setTextAlign('justify').run()}><AlignJustify className="size-4" /></ToolButton>
        {separator}
        <ToolButton label="Link" active={editor.isActive('link')} disabled={sourceMode} onClick={setLink}><Link2 className="size-4" /></ToolButton>
        <ToolButton label="Limpar formatação" disabled={sourceMode} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}><Eraser className="size-4" /></ToolButton>
        <ToolButton
          label={sourceMode ? 'Voltar ao editor visual' : 'Editar HTML'}
          active={sourceMode}
          onClick={() => {
            if (sourceMode) editor.commands.setContent(value, { emitUpdate: false });
            setSourceMode(current => !current);
          }}
        >
          <Code2 className="size-4" />
        </ToolButton>
      </div>
      {sourceMode ? (
        <textarea
          id={`${id}-html`}
          aria-label="HTML do conteúdo"
          spellCheck={false}
          value={value}
          onChange={event => onChange(event.target.value)}
          rows={6}
          className="block w-full resize-y bg-card px-3 py-2 font-mono text-xs outline-none"
        />
      ) : (
        <EditorContent editor={editor} />
      )}
      <p className={`border-t border-border/60 px-3 py-1 text-right text-xs ${value.length > maxLength ? 'text-destructive' : 'text-muted-foreground'}`}>
        {value.length}/{maxLength}
      </p>
    </div>
  );
}
