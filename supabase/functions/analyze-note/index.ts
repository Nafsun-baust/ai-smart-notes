import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { GoogleGenAI } from "npm:@google/genai@^3.8.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface AiAnalysisResult {
  summary: string;
  tags: string[];
  action_items: string[];
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
] as const;

async function analyzeNoteWithGemini(
  apiKey: string,
  title: string,
  content: string,
): Promise<AiAnalysisResult> {
  const ai = new GoogleGenAI({ apiKey });

  let rawText: string | null = null;
  let lastError: unknown = null;

  for (const model of GEMINI_MODELS) {
    try {
      const interaction = await ai.interactions.create({
        model,
        system_instruction:
          "You are a concise productivity assistant. Analyze the user's note and return structured JSON containing a short summary, 2 to 4 lowercase topic tags, and up to 3 concrete action items (empty array if none apply).",
        input: `Note Title: ${title}\n\nNote Content:\n${content}`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              summary: {
                type: "string",
                description: "A clear 1-2 sentence summary of the note.",
              },
              tags: {
                type: "array",
                items: { type: "string" },
                description:
                  "2 to 4 short lowercase topic tags without # prefix.",
              },
              action_items: {
                type: "array",
                items: { type: "string" },
                description:
                  "0 to 3 concise, actionable next steps extracted from the note.",
              },
            },
            required: ["summary", "tags", "action_items"],
          },
        },
        generation_config: {
          max_output_tokens: 500,
        },
      });

      if (interaction.output_text) {
        rawText = interaction.output_text;
        break;
      }
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`Model ${model} failed, trying fallback:`, msg);
      // Only retry next model on transient overload/rate-limit/availability errors
      if (!/(503|429|500|overload|high demand|unavailable)/i.test(msg)) {
        throw err;
      }
    }
  }

  if (!rawText) {
    throw lastError instanceof Error
      ? lastError
      : new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(rawText) as Partial<AiAnalysisResult>;

  return {
    summary:
      typeof parsed.summary === "string" && parsed.summary.trim().length > 0
        ? parsed.summary.trim()
        : "No summary generated.",
    tags: Array.isArray(parsed.tags)
      ? parsed.tags
          .filter((tag): tag is string => typeof tag === "string")
          .map((tag) => tag.trim().toLowerCase().replace(/^#/, ""))
          .filter(Boolean)
          .slice(0, 4)
      : [],
    action_items: Array.isArray(parsed.action_items)
      ? parsed.action_items
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 3)
      : [],
  };
}

Deno.serve(async (req: Request) => {
  // 1. Handle CORS preflight request from browser
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed. Use POST." }, 405);
  }

  try {
    // 2. Verify Authorization Bearer token exists
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return jsonResponse({ error: "Missing Authorization header." }, 401);
    }
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");

    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse(
        { error: "Supabase environment variables are not configured." },
        500,
      );
    }

    if (!geminiApiKey) {
      return jsonResponse(
        {
          error:
            "GEMINI_API_KEY secret is missing. Set it via Supabase Dashboard or CLI.",
        },
        500,
      );
    }

    // 3. Create user-scoped Supabase client so RLS policies remain enforced
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized user." }, 401);
    }

    // 4. Validate request payload
    const body = (await req.json()) as { noteId?: unknown };
    const noteId = typeof body.noteId === "string" ? body.noteId.trim() : "";

    if (!noteId) {
      return jsonResponse({ error: "noteId is required." }, 400);
    }

    // 5. Fetch the note (RLS automatically guarantees ownership)
    const { data: note, error: fetchError } = await supabase
      .from("notes")
      .select("id, title, content")
      .eq("id", noteId)
      .single();

    if (fetchError || !note) {
      return jsonResponse({ error: "Note not found or access denied." }, 404);
    }

    // 6. Call Gemini Interactions API for structured JSON analysis
    const analysis = await analyzeNoteWithGemini(
      geminiApiKey,
      note.title,
      note.content,
    );

    // 7. Save AI results back to PostgreSQL
    const { data: updatedNote, error: updateError } = await supabase
      .from("notes")
      .update({
        ai_summary: analysis.summary,
        ai_tags: analysis.tags,
        ai_action_items: analysis.action_items,
        analyzed_at: new Date().toISOString(),
      })
      .eq("id", note.id)
      .select("*")
      .single();

    if (updateError || !updatedNote) {
      return jsonResponse(
        { error: "Failed to save AI analysis to database." },
        500,
      );
    }

    return jsonResponse({ note: updatedNote }, 200);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected server error.";
    console.error("analyze-note error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
