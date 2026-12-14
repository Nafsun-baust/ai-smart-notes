import { CheckCircle2, Loader2, Sparkles, Tag, Trash2 } from "lucide-react";
import type { Note } from "../types/note";

interface NoteCardProps {
  note: Note;
  isAnalyzing: boolean;
  isDeleting: boolean;
  onAnalyze: (noteId: string) => Promise<void>;
  onDelete: (noteId: string) => Promise<void>;
  onTagClick: (tag: string) => void;
}

export function NoteCard({
  note,
  isAnalyzing,
  isDeleting,
  onAnalyze,
  onDelete,
  onTagClick,
}: NoteCardProps) {
  const formattedDate = new Date(note.created_at).toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  );

  const hasAnalysis = Boolean(note.ai_summary);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {note.title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">{formattedDate}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isAnalyzing || isDeleting}
            onClick={() => void onAnalyze(note.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {isAnalyzing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {isAnalyzing
              ? "Analyzing..."
              : hasAnalysis
                ? "Re-analyze"
                : "Analyze with AI"}
          </button>

          <button
            type="button"
            aria-label="Delete note"
            disabled={isDeleting || isAnalyzing}
            onClick={() => void onDelete(note.id)}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-1.5 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
        {note.content}
      </p>

      {hasAnalysis && (
        <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            AI Structured Analysis
          </div>

          <p className="text-sm leading-relaxed text-slate-700">
            {note.ai_summary}
          </p>

          {note.ai_action_items.length > 0 && (
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-semibold text-slate-700">
                Action Items
              </p>
              <ul className="space-y-1">
                {note.ai_action_items.map((item, idx) => (
                  <li
                    key={`${note.id}-action-${idx}`}
                    className="flex items-start gap-2 text-xs text-slate-700"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {note.ai_tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {note.ai_tags.map((tag) => (
                <button
                  key={`${note.id}-tag-${tag}`}
                  type="button"
                  onClick={() => onTagClick(tag)}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-100 cursor-pointer"
                >
                  <Tag className="h-3 w-3" />
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
