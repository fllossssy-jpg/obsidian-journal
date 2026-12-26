import React, { useMemo, useState } from 'react';
import { Pin, Plus, Search, Trash2, Check, X } from 'lucide-react';
import { Mood, Note, NoteCategory } from '../types';

interface Props {
  notes: Note[];
  onSave: (note: Note) => void;
  onDelete: (id: string) => void;
}

const CATEGORIES: NoteCategory[] = ['Thought', 'Rule', 'Lesson', 'To-do', 'Mantra', 'Letter'];
const MOODS: Mood[] = ['Calm', 'Focused', 'Confident', 'Grateful', 'Anxious', 'Tilted'];

export const NotesView: React.FC<Props> = ({ notes, onSave, onDelete }) => {
  const [filter, setFilter] = useState<'All' | NoteCategory>('All');
  const [query, setQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NoteCategory>('Thought');
  const [mood, setMood] = useState<Mood | null>('Calm');
  const [pinned, setPinned] = useState(false);

  const openNew = (cat: NoteCategory = 'Thought') => {
    setEditing(null);
    setTitle('');
    setBody('');
    setCategory(cat);
    setMood('Calm');
    setPinned(false);
    setComposerOpen(true);
  };

  const openEdit = (n: Note) => {
    setEditing(n);
    setTitle(n.title);
    setBody(n.body);
    setCategory(n.category);
    setMood(n.mood ?? null);
    setPinned(n.pinned);
    setComposerOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    const now = new Date().toISOString();
    onSave({
      id: editing?.id ?? `n-${Date.now()}`,
      title: title.trim() || category,
      body: body.trim(),
      category,
      mood,
      pinned,
      done: editing?.done ?? false,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });
    setComposerOpen(false);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        if (filter !== 'All' && n.category !== filter) return false;
        if (q && !`${n.title} ${n.body} ${n.category}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, filter, query]);

  const counts = useMemo(
    () => ({
      total: notes.length,
      rules: notes.filter((n) => n.category === 'Rule').length,
      lessons: notes.filter((n) => n.category === 'Lesson').length,
      todos: notes.filter((n) => n.category === 'To-do' && !n.done).length,
    }),
    [notes]
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
          <p className="text-xs text-muted mt-0.5">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>
        <button
          onClick={() => openNew('Thought')}
          className="m-btn-accent px-4 py-2 rounded-full text-xs flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" /> New note
        </button>
      </div>

      {/* Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { k: 'Total notes', v: counts.total },
          { k: 'Rules', v: counts.rules },
          { k: 'Lessons', v: counts.lessons },
          { k: 'Open to-dos', v: counts.todos },
        ].map((c) => (
          <div key={c.k} className="m-card p-3.5">
            <p className="text-[11px] text-muted">{c.k}</p>
            <p className="text-lg font-mono font-semibold mt-0.5">{c.v}</p>
          </div>
        ))}
      </div>

      {/* Search + Category Pills */}
      <div className="m-card p-3 space-y-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search thoughts, rules, lessons…"
            className="m-input w-full pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(['All', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className="px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition border"
              style={{
                background: filter === cat ? 'var(--accent)' : 'transparent',
                color: filter === cat ? 'var(--accent-ink)' : 'var(--text-muted)',
                borderColor: filter === cat ? 'var(--accent)' : 'var(--border)',
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.length === 0 ? (
          <div className="m-card col-span-full py-10 text-center text-xs text-muted">
            No notes here yet. Tap &ldquo;New note&rdquo; to start.
          </div>
        ) : (
          filtered.map((n) => (
            <article
              key={n.id}
              onClick={() => openEdit(n)}
              className="m-card p-4 hover:bg-white/[0.03] cursor-pointer transition flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                      style={{ background: 'var(--surface-hover)', color: 'var(--accent)' }}
                    >
                      {n.category}
                    </span>
                    {n.mood && <span className="text-[11px] text-muted">{n.mood}</span>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {n.category === 'To-do' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSave({ ...n, done: !n.done });
                        }}
                        className="w-5 h-5 rounded-md border flex items-center justify-center"
                        style={{
                          borderColor: n.done ? 'var(--accent)' : 'var(--border-strong)',
                          background: n.done ? 'var(--accent)' : 'transparent',
                          color: 'var(--accent-ink)',
                        }}
                      >
                        {n.done && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>
                    )}
                    {n.pinned && <Pin className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />}
                  </div>
                </div>
                <h3 className={`text-[15px] font-semibold tracking-tight ${n.done ? 'line-through opacity-50' : ''}`}>
                  {n.title}
                </h3>
                <p className="text-xs text-muted leading-relaxed mt-1.5 whitespace-pre-line">{n.body}</p>
              </div>
              <p className="text-[11px] font-mono text-muted">
                {new Date(n.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </article>
          ))
        )}
      </div>

      {/* Composer Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center animate-fade-in">
          <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setComposerOpen(false)} />
          <form
            onSubmit={submit}
            className="relative z-10 w-full max-w-lg rounded-t-[24px] sm:rounded-[24px] border p-5 space-y-4 shadow-2xl animate-sheet-up"
            style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPinned((p) => !p)}
                  className="px-2.5 py-1 rounded-full text-[11px] border flex items-center gap-1"
                  style={{
                    borderColor: pinned ? 'var(--accent)' : 'var(--border)',
                    background: pinned ? 'var(--accent)' : 'transparent',
                    color: pinned ? 'var(--accent-ink)' : 'var(--text-muted)',
                  }}
                >
                  <Pin className="w-3 h-3" /> {pinned ? 'Pinned' : 'Pin'}
                </button>
                {editing && (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(editing.id);
                      setComposerOpen(false);
                    }}
                    className="p-1.5 rounded-full text-muted hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button type="button" onClick={() => setComposerOpen(false)} className="p-1.5 rounded-full hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className="px-3 py-1 rounded-full text-xs border"
                  style={{
                    background: category === c ? 'var(--accent)' : 'transparent',
                    color: category === c ? 'var(--accent-ink)' : 'var(--text-muted)',
                    borderColor: category === c ? 'var(--accent)' : 'var(--border)',
                  }}
                >
                  {c}
                </button>
              ))}
            </div>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title"
              className="w-full text-lg font-semibold bg-transparent outline-none placeholder:text-muted"
            />
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write clearly and honestly…"
              className="m-input w-full text-sm leading-relaxed p-3 resize-none"
            />

            <div className="flex flex-wrap gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(mood === m ? null : m)}
                  className="px-2.5 py-1 rounded-full text-[11px] border"
                  style={{
                    background: mood === m ? 'var(--surface-hover)' : 'transparent',
                    borderColor: mood === m ? 'var(--accent)' : 'var(--border)',
                    color: mood === m ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setComposerOpen(false)} className="px-4 py-2 text-xs text-muted">
                Cancel
              </button>
              <button type="submit" className="m-btn-accent px-5 py-2 rounded-full text-xs">
                Save note
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
