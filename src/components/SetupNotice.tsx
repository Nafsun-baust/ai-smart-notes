import { AlertTriangle } from "lucide-react";

export function SetupNotice() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-lg rounded-2xl border border-amber-200 bg-white p-8 shadow-xs">
        <div className="mb-4 flex items-center gap-3 text-amber-600">
          <AlertTriangle className="h-6 w-6 shrink-0" />
          <h1 className="text-lg font-bold text-slate-900">
            Supabase Environment Not Configured
          </h1>
        </div>

        <p className="text-sm leading-relaxed text-slate-600">
          Create a <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-800">.env</code>{" "}
          file in the project root by copying{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-800">.env.example</code>,
          then add your Supabase project credentials:
        </p>

        <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key`}
        </pre>

        <p className="mt-4 text-xs text-slate-500">
          After saving <code className="font-semibold">.env</code>, restart the
          Vite dev server (<code className="font-semibold">npm run dev</code>).
          See <code className="font-semibold">README.md</code> for the full SQL
          schema and Edge Function deployment steps.
        </p>
      </div>
    </div>
  );
}
