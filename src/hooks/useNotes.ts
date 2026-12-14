import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type {
  AnalyzeNoteResponse,
  CreateNoteInput,
  Note,
} from "../types/note";

interface UseNotesReturn {
  notes: Note[];
  loading: boolean;
  error: string | null;
  analyzingId: string | null;
  deletingId: string | null;
  createNote: (input: CreateNoteInput) => Promise<boolean>;
  deleteNote: (noteId: string) => Promise<void>;
  analyzeNote: (noteId: string) => Promise<void>;
  clearError: () => void;
}

export function useNotes(userId: string | null): UseNotesReturn {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchNotes = useCallback(async () => {
    if (!supabase || !userId) {
      setNotes([]);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: fetchError } = await supabase
      .from("notes")
      .select("*")
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setNotes((data as Note[]) ?? []);
    }

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void fetchNotes();
  }, [fetchNotes]);

  const createNote = async (input: CreateNoteInput): Promise<boolean> => {
    if (!supabase || !userId) return false;

    setError(null);
    const { data, error: insertError } = await supabase
      .from("notes")
      .insert({
        user_id: userId,
        title: input.title.trim(),
        content: input.content.trim(),
      })
      .select("*")
      .single();

    if (insertError) {
      setError(insertError.message);
      return false;
    }

    if (data) {
      setNotes((prev) => [data as Note, ...prev]);
    }
    return true;
  };

  const deleteNote = async (noteId: string): Promise<void> => {
    if (!supabase) return;

    setDeletingId(noteId);
    setError(null);

    const { error: deleteError } = await supabase
      .from("notes")
      .delete()
      .eq("id", noteId);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setNotes((prev) => prev.filter((note) => note.id !== noteId));
    }

    setDeletingId(null);
  };

  const analyzeNote = async (noteId: string): Promise<void> => {
    if (!supabase) return;

    setAnalyzingId(noteId);
    setError(null);

    try {
      const { data, error: invokeError } =
        await supabase.functions.invoke<AnalyzeNoteResponse>("analyze-note", {
          body: { noteId },
        });

      if (invokeError) {
        setError(
          invokeError.message ||
            "Could not reach Edge Function. Make sure analyze-note is deployed.",
        );
        return;
      }

      if (data?.error) {
        setError(data.error);
        return;
      }

      if (data?.note) {
        const updatedNote = data.note;
        setNotes((prev) =>
          prev.map((item) => (item.id === updatedNote.id ? updatedNote : item)),
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to analyze note with AI.",
      );
    } finally {
      setAnalyzingId(null);
    }
  };

  const clearError = () => setError(null);

  return {
    notes,
    loading,
    error,
    analyzingId,
    deletingId,
    createNote,
    deleteNote,
    analyzeNote,
    clearError,
  };
}
