import { useState, type FormEvent } from "react";
import { Loader2, Plus } from "lucide-react";
import type { CreateNoteInput } from "../types/note";

interface NoteComposerProps {
  onCreate: (input: CreateNoteInput) => Promise<boolean>;
}

export function NoteComposer({ onCreate }: NoteComposerProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  const canSubmit = title.trim().length > 0 && content.trim().length > 0;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit || saving) return;

    setSaving(true);
    const created = await onCreate({ title, content });
    if (created) {
      setTitle("");
      setContent("");
    }
    setSaving(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">New Note</h2>
        <span className="text-xs text-slate-400">
          {content.length} chars
        </span>
      </div>

      <div className="space-y-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="Note title (e.g., Client Kickoff Meeting Notes)"
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />

        <textarea
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your meeting notes, study summary, or project ideas here... Then click 'Analyze with AI' to generate a structured summary, tags, and action items."
          className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={!canSubmit || saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Save Note
          </button>
        </div>
      </div>
    </form>
  );
}
