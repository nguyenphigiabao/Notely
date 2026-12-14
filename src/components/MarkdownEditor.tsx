import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { useEffect, useRef } from 'react';

interface MarkdownEditorProps {
  noteId: string;
  content: string;
  fontSize: number;
  onChange: (value: string) => void;
}

const markdownHighlightStyle = HighlightStyle.define([
  {
    tag: tags.heading1,
    fontSize: '1.85em',
    fontWeight: '700',
    lineHeight: '1.3',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    color: 'var(--text-primary)',
  },
  {
    tag: tags.heading2,
    fontSize: '1.45em',
    fontWeight: '700',
    lineHeight: '1.35',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    color: 'var(--text-primary)',
  },
  {
    tag: tags.heading3,
    fontSize: '1.22em',
    fontWeight: '600',
    lineHeight: '1.4',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    color: 'var(--text-primary)',
  },
  {
    tag: [tags.heading4, tags.heading5, tags.heading6],
    fontSize: '1.08em',
    fontWeight: '600',
    color: 'var(--text-primary)',
  },
  {
    tag: tags.strong,
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  {
    tag: tags.emphasis,
    fontStyle: 'italic',
    color: 'var(--text-primary)',
  },
  {
    tag: tags.strikethrough,
    textDecoration: 'line-through',
    color: 'var(--text-secondary)',
  },
  {
    tag: tags.link,
    color: 'var(--accent)',
    textDecoration: 'underline',
  },
  {
    tag: tags.url,
    color: 'var(--accent)',
  },
  {
    tag: tags.monospace,
    backgroundColor: 'var(--bg-hover)',
    borderRadius: '4px',
    padding: '1px 4px',
  },
  {
    tag: tags.quote,
    color: 'var(--text-secondary)',
    fontStyle: 'italic',
  },
  {
    tag: tags.list,
    color: 'var(--accent)',
  },
  {
    tag: tags.meta,
    color: 'var(--text-muted)',
  },
  {
    tag: tags.processingInstruction,
    color: 'var(--text-muted)',
  },
]);

function wrapSelection(view: EditorView, marker: string): boolean {
  const { from, to } = view.state.selection.main;
  const selected = view.state.sliceDoc(from, to);
  const inserted = `${marker}${selected}${marker}`;
  view.dispatch({
    changes: { from, to, insert: inserted },
    selection: {
      anchor: from + marker.length,
      head: from + marker.length + selected.length,
    },
  });
  return true;
}

function createEditorTheme(fontSize: number) {
  return EditorView.theme({
    '&': {
      fontSize: `${fontSize}px`,
      color: 'var(--text-primary)',
      backgroundColor: 'transparent',
    },
    '.cm-content': {
      fontFamily: "'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace",
      lineHeight: '1.72',
      caretColor: 'var(--cursor-color)',
      padding: '0 0 64px 0',
    },
    '.cm-line': {
      padding: '1px 0',
    },
    '.cm-cursor, .cm-dropCursor': {
      borderLeftColor: 'var(--cursor-color)',
      borderLeftWidth: '2px',
    },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
      backgroundColor: 'var(--selection-bg)',
    },
    '.cm-activeLine': {
      backgroundColor: 'transparent',
    },
    '.cm-gutters': {
      display: 'none',
    },
    '.cm-placeholder': {
      color: 'var(--text-muted)',
    },
  });
}

export function MarkdownEditor({
  noteId,
  content,
  fontSize,
  onChange,
}: MarkdownEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const activeNoteIdRef = useRef<string | null>(null);
  const suppressChangeRef = useRef(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    activeNoteIdRef.current = null;

    const state = EditorState.create({
      doc: '',
      extensions: [
        history(),
        keymap.of([
          {
            key: 'Mod-b',
            run: (view) => wrapSelection(view, '**'),
          },
          {
            key: 'Mod-i',
            run: (view) => wrapSelection(view, '*'),
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        markdown({ base: markdownLanguage }),
        syntaxHighlighting(markdownHighlightStyle),
        createEditorTheme(fontSize),
        EditorView.lineWrapping,
        placeholder('Start writing in Markdown...'),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !suppressChangeRef.current) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: host,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [fontSize]);

  // Swap document cleanly when switching notes or when fontSize rebuilds the EditorView.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const noteSwitched = activeNoteIdRef.current !== noteId;
    activeNoteIdRef.current = noteId;

    const currentDoc = view.state.doc.toString();
    if (noteSwitched || currentDoc !== content) {
      suppressChangeRef.current = true;
      view.dispatch({
        changes: {
          from: 0,
          to: currentDoc.length,
          insert: content,
        },
      });
      suppressChangeRef.current = false;
      if (noteSwitched) {
        view.focus();
      }
    }
  }, [noteId, content, fontSize]);

  return (
    <div
      className="editor-container"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          viewRef.current?.focus();
        }
      }}
    >
      <div className="editor-inner" ref={containerRef} />
    </div>
  );
}
