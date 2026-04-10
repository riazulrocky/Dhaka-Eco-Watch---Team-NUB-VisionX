import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  buildAssistantResponse,
  clearAssistantHistory,
  createAssistantMessage,
  loadAssistantHistory,
  saveAssistantHistory,
  type AssistantCitation,
  type AssistantMessage,
} from "@/services/chatAssistantService";
import { askAssistantApi } from "@/services/assistantApi";

const QUICK_PROMPTS = [
  "Current project status summary",
  "How do risk email alerts work in this project?",
  "What should citizens do in high AQI areas?",
  "How can government users update action status?",
  "How can admin control thresholds and alerts?",
  "How do I run this project locally?",
  "Where is API used in this project?",
  "Top 3 highest risk areas right now",
];

export function AssistantPage() {
  const { currentUser, areas, alerts, notifications, settings, users, requests } = useAuth();
  const [messageInput, setMessageInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [assistantMode, setAssistantMode] = useState<"remote-ai" | "local-fallback">("local-fallback");
  const [cloudStatusMessage, setCloudStatusMessage] = useState("");
  const [messages, setMessages] = useState<AssistantMessage[]>([]);

  async function streamAssistantReply(params: {
    baseMessages: AssistantMessage[];
    text: string;
    source: "remote-ai" | "local-fallback";
    citations: AssistantCitation[];
  }): Promise<AssistantMessage[]> {
    if (!currentUser) {
      return params.baseMessages;
    }

    const draft = createAssistantMessage("assistant", "", {
      source: params.source,
      citations: params.citations,
    });

    let working = [...params.baseMessages, draft];
    setMessages(working);

    const words = params.text.split(/\s+/).filter(Boolean);
    let assembled = "";

    for (const word of words) {
      assembled = assembled ? `${assembled} ${word}` : word;
      working = working.map((item) => (item.id === draft.id ? { ...item, text: assembled } : item));
      setMessages(working);
      // Keep the typing experience fluid and readable.
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => window.setTimeout(resolve, 18));
    }

    saveAssistantHistory(currentUser.id, working);
    return working;
  }

  const context = useMemo(
    () => ({
      role: currentUser?.role ?? "general",
      areas,
      alerts,
      notifications,
      settings,
      users,
      pendingRequests: requests.filter((item) => item.status === "pending").length,
    }),
    [alerts, areas, currentUser?.role, notifications, requests, settings, users],
  );

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    const history = loadAssistantHistory(currentUser.id);
    if (history.length > 0) {
      setMessages(history);
      return;
    }

    const welcome = createAssistantMessage(
      "assistant",
      "Welcome to EcoWatch AI Assistant. Ask me about environment insights, role permissions, alerts, notifications, setup commands, or API flow.",
    );
    setMessages([welcome]);
    saveAssistantHistory(currentUser.id, [welcome]);
  }, [currentUser]);

  function persist(next: AssistantMessage[]) {
    if (!currentUser) {
      return;
    }
    setMessages(next);
    saveAssistantHistory(currentUser.id, next);
  }

  async function askQuestion(raw: string) {
    if (!currentUser || isTyping) {
      return;
    }

    const trimmed = raw.trim();
    if (!trimmed) {
      return;
    }

    const userMessage = createAssistantMessage("user", trimmed);
    const nextUserState = [...messages, userMessage];
    persist(nextUserState);

    setMessageInput("");
    setIsTyping(true);

    const liveSummary = `high=${areas.filter((area) => area.riskLevel === "high").length}, moderate=${areas.filter((area) => area.riskLevel === "moderate").length}, alerts=${alerts.length}, notifications=${notifications.length}, pending=${requests.filter((item) => item.status === "pending").length}`;

    const apiResult = await askAssistantApi({
      question: trimmed,
      role: context.role,
      liveSummary,
      recentMessages: nextUserState.map((item) => ({ sender: item.sender, text: item.text })),
    });

    let answer = apiResult.ok ? apiResult.message : "";
    let mode: "remote-ai" | "local-fallback" = apiResult.source;
    let citations = apiResult.citations;

    if (!apiResult.ok || apiResult.source === "local-fallback") {
      const local = buildAssistantResponse(trimmed, context);
      answer = local.text;
      mode = "local-fallback";
      citations = local.citations;

      if (apiResult.message) {
        setCloudStatusMessage(apiResult.message);
      }
    } else {
      setCloudStatusMessage("");
    }

    const nextAssistantState = await streamAssistantReply({
      baseMessages: nextUserState,
      text: answer,
      source: mode,
      citations,
    });

    setAssistantMode(mode);
    persist(nextAssistantState);
    setIsTyping(false);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await askQuestion(messageInput);
  }

  function handleReset() {
    if (!currentUser) {
      return;
    }

    clearAssistantHistory(currentUser.id);
    const resetMessage = createAssistantMessage(
      "assistant",
      "Conversation reset complete. Ask anything about this project or environmental risk response.",
    );
    persist([resetMessage]);
  }

  if (!currentUser) {
    return null;
  }

  const highCount = areas.filter((area) => area.riskLevel === "high").length;
  const moderateCount = areas.filter((area) => area.riskLevel === "moderate").length;

  return (
    <section className="assistant-root">
      <header className="assistant-hero panel">
        <p>Smart Guidance for Every Account</p>
        <h1>EcoWatch AI Assistant</h1>
        <span>
          Personalized support for {currentUser.role.toUpperCase()} users. Live context: {highCount} high-risk,
          {" "}
          {moderateCount} moderate-risk areas.
        </span>
        <span>Mode: {assistantMode === "remote-ai" ? "Cloud AI" : "Local Smart Fallback"}</span>
        {cloudStatusMessage ? <span>Cloud status: {cloudStatusMessage}</span> : null}
      </header>

      <div className="assistant-layout">
        <aside className="assistant-side panel">
          <h2>Quick Questions</h2>
          <div className="assistant-prompts">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="assistant-chip"
                disabled={isTyping}
                onClick={() => {
                  void askQuestion(prompt);
                }}
              >
                {prompt}
              </button>
            ))}
          </div>

          <h2>Live Snapshot</h2>
          <ul className="assistant-metrics">
            <li>Total alerts logged: {alerts.length}</li>
            <li>Total notifications logged: {notifications.length}</li>
            <li>Pending account requests: {requests.filter((item) => item.status === "pending").length}</li>
            <li>Email alerts enabled: {settings.emailAlertsEnabled ? "Yes" : "No"}</li>
          </ul>

          <button type="button" className="assistant-reset" onClick={handleReset}>
            Reset Conversation
          </button>
        </aside>

        <main className="assistant-chat panel">
          <div className="assistant-thread">
            {messages.map((item) => (
              <article
                key={item.id}
                className={item.sender === "assistant" ? "assistant-bubble assistant-bubble-ai" : "assistant-bubble assistant-bubble-user"}
              >
                <p>{item.text}</p>
                {item.sender === "assistant" && item.citations && item.citations.length > 0 ? (
                  <div className="assistant-citations">
                    {item.citations.map((citation) => (
                      <span key={`${item.id}-${citation.path}`}>
                        {citation.label}: {citation.path}
                      </span>
                    ))}
                  </div>
                ) : null}
                <span>{new Date(item.createdAt).toLocaleTimeString()}</span>
              </article>
            ))}
            {isTyping ? <div className="assistant-typing">Assistant is preparing your answer...</div> : null}
          </div>

          <form onSubmit={onSubmit} className="assistant-compose">
            <textarea
              value={messageInput}
              onChange={(event) => setMessageInput(event.target.value)}
              placeholder="Ask about environment, risk alerts, project setup, API, dashboard features, or account permissions..."
              rows={3}
              disabled={isTyping}
            />
            <button type="submit" disabled={isTyping}>
              {isTyping ? "Thinking..." : "Send Question"}
            </button>
          </form>
        </main>
      </div>
    </section>
  );
}
