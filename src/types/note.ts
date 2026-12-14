export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  ai_summary: string | null;
  ai_tags: string[];
  ai_action_items: string[];
  analyzed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateNoteInput {
  title: string;
  content: string;
}

export interface AnalyzeNoteResponse {
  note?: Note;
  error?: string;
}
