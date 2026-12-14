import { FileText } from "lucide-react";

interface EmptyStateProps {
  hasFilter: boolean;
  onResetFilter: () => void;
}

export function EmptyState({ hasFilter, onResetFilter }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <FileText className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">
        {hasFilter ? "No matching notes found" : "No notes yet"}
      </h3>
      <p className="mt-1 max-w-sm text-xs text-slate-500">
        {hasFilter
          ? "Try clearing your search query or selected tag."
          : "Create your first note above, then click 'Analyze with AI' to generate a summary, tags, and action items."}
      </p>
      {hasFilter && (
        <button
          type="button"
          onClick={onResetFilter}
          className="mt-4 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
