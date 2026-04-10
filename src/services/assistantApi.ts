type ChatApiResult = {
  ok: boolean;
  message: string;
  source: "remote-ai" | "local-fallback";
  citations: Array<{ label: string; path: string }>;
};

export async function askAssistantApi(params: {
  question: string;
  role: string;
  liveSummary: string;
  recentMessages: Array<{ sender: "user" | "assistant"; text: string }>;
}): Promise<ChatApiResult> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    const data = (await response.json()) as {
      ok?: boolean;
      message?: string;
      source?: "remote-ai" | "local-fallback";
      citations?: Array<{ label: string; path: string }>;
    };

    if (!response.ok || !data.ok || !data.message) {
      return {
        ok: false,
        message: data.message ?? "Chat API request failed.",
        source: data.source ?? "local-fallback",
        citations: data.citations ?? [],
      };
    }

    return {
      ok: true,
      message: data.message,
      source: data.source ?? "remote-ai",
      citations: data.citations ?? [],
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Assistant API unreachable.",
      source: "local-fallback",
      citations: [],
    };
  }
}
