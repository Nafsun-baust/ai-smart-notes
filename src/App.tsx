import { useMemo, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { isSupabaseConfigured } from "./lib/supabase";
import { useAuth } from "./hooks/useAuth";
import { useNotes } from "./hooks/useNotes";
import { AuthForm } from "./components/AuthForm";
import { EmptyState } from "./components/EmptyState";
import { Header } from "./components/Header";
import { NoteCard } from "./components/NoteCard";
import { NoteComposer } from "./components/NoteComposer";
import { SetupNotice } from "./components/SetupNotice";

export default function App() {
  const { user, loading: authLoading, signIn, signUp, signOut } = useAuth();
  const {
    notes,
    loading: notesLoading,
    error,
    analyzingId,
    deletingId,
    createNote,
    deleteNote,
    analyzeNote,
    clearError,
  } = useNotes(user?.id ?? null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const note of notes) {
      for (const tag of note.ai_tags) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet).sort();
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return notes.filter((note) => {
      const matchesTag = !selectedTag || note.ai_tags.includes(selectedTag);
      const matchesQuery =
        !query ||
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query) ||
        (note.ai_summary?.toLowerCase().includes(query) ?? false);

      return matchesTag && matchesQuery;
    });
  }, [notes, searchQuery, selectedTag]);

  if (!isSupabaseConfigured) {
    return <SetupNotice />;
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!user) {
    return <AuthForm onSignIn={signIn} onSignUp={signUp} />;
  }

  const hasFilter = Boolean(searchQuery.trim() || selectedTag);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header userEmail={user.email ?? "Signed in"} onSignOut={signOut} />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        <NoteComposer onCreate={createNote} />

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss error"
              className="rounded-lg p-1 hover:bg-red-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Your Notes ({filteredNotes.length})
            </h2>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  selectedTag === null
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                }`}
              >
                All tags
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setSelectedTag((prev) => (prev === tag ? null : tag))
                  }
                  className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                    selectedTag === tag
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          {notesLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
            </div>
          ) : filteredNotes.length === 0 ? (
            <EmptyState
              hasFilter={hasFilter}
              onResetFilter={() => {
                setSearchQuery("");
                setSelectedTag(null);
              }}
            />
          ) : (
            <div className="space-y-4">
              {filteredNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  isAnalyzing={analyzingId === note.id}
                  isDeleting={deletingId === note.id}
                  onAnalyze={analyzeNote}
                  onDelete={deleteNote}
                  onTagClick={(tag) =>
                    setSelectedTag((prev) => (prev === tag ? null : tag))
                  }
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
