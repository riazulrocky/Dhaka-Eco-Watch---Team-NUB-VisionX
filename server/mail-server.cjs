const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const port = Number(process.env.MAIL_SERVER_PORT || 8787);

function hasRealApiKey(value) {
  if (!value) {
    return false;
  }
  const normalized = String(value).trim().toLowerCase();
  if (!normalized) {
    return false;
  }
  const placeholderFragments = ["your_", "replace", "example", "dummy", "paste"];
  return !placeholderFragments.some((fragment) => normalized.includes(fragment));
}

const CHAT_SYSTEM_PROMPT = [
  "You are EcoWatch Assistant for Dhaka EcoWatch.",
  "Answer only project-related and environment risk-related questions.",
  "Keep answers practical, direct, and easy for non-technical users.",
  "Adapt tone and action points by role: admin, government, or general user.",
  "If uncertain, clearly say what to verify in the dashboard or admin panel.",
].join(" ");

function rolePrompt(role) {
  if (role === "admin") {
    return "User role is admin. Prioritize governance controls, approvals, data edits, and operations monitoring.";
  }
  if (role === "government") {
    return "User role is government. Prioritize area assignments, response actions, and escalation guidance.";
  }
  return "User role is general. Prioritize citizen safety guidance and easy dashboard usage steps.";
}

function citationsForQuestion(question) {
  const q = String(question || "").toLowerCase();

  if (q.includes("email") || q.includes("mail") || q.includes("alert")) {
    return [
      { label: "Alert Engine", path: "src/services/alertService.ts" },
      { label: "Mail API Client", path: "src/services/emailApi.ts" },
      { label: "Mail Server", path: "server/mail-server.cjs" },
    ];
  }

  if (q.includes("notification") || q.includes("push")) {
    return [
      { label: "Notification Service", path: "src/services/notificationService.ts" },
      { label: "Notifications Page", path: "src/pages/NotificationsPage.tsx" },
      { label: "Service Worker", path: "public/notification-sw.js" },
    ];
  }

  if (q.includes("auth") || q.includes("role") || q.includes("permission") || q.includes("signup")) {
    return [
      { label: "Auth Context", path: "src/context/AuthContext.tsx" },
      { label: "Protected Route", path: "src/components/ProtectedRoute.tsx" },
      { label: "Sign Up Page", path: "src/pages/SignUpPage.tsx" },
    ];
  }

  if (q.includes("dashboard") || q.includes("risk") || q.includes("aqi")) {
    return [
      { label: "Dashboard", path: "src/pages/DashboardPage.tsx" },
      { label: "Admin Dashboard", path: "src/pages/AdminDashboardPage.tsx" },
      { label: "Seed Risk Data", path: "src/data/mockData.ts" },
    ];
  }

  if (q.includes("run") || q.includes("build") || q.includes("command") || q.includes("setup")) {
    return [
      { label: "Scripts", path: "package.json" },
      { label: "Env Setup", path: ".env.example" },
      { label: "README", path: "README.md" },
    ];
  }

  return [{ label: "Routing", path: "src/App.tsx" }];
}

function normalizedProviderSetting() {
  const value = String(process.env.LLM_PROVIDER || "auto").trim().toLowerCase();
  if (value === "gemini" || value === "openai" || value === "auto") {
    return value;
  }
  return "auto";
}

function resolveKeys() {
  const legacyKey = process.env.LLM_API_KEY;
  const geminiKeyFromEnv = process.env.LLM_GEMINI_API_KEY;
  const openAiKeyFromEnv = process.env.LLM_OPENAI_API_KEY;

  const provider = normalizedProviderSetting();
  const legacyLooksGemini = String(legacyKey || "").startsWith("AIza");

  const geminiKey =
    geminiKeyFromEnv ||
    ((provider === "gemini" || (provider === "auto" && legacyLooksGemini)) ? legacyKey : undefined);
  const openAiKey =
    openAiKeyFromEnv ||
    ((provider === "openai" || (provider === "auto" && !legacyLooksGemini)) ? legacyKey : undefined);

  return { geminiKey, openAiKey };
}

function resolveProviderOrder() {
  const provider = normalizedProviderSetting();
  if (provider === "gemini") {
    return ["gemini", "openai"];
  }
  if (provider === "openai") {
    return ["openai", "gemini"];
  }
  return ["openai", "gemini"];
}

function buildPromptText(params) {
  const recent = params.recentMessages
    .slice(-8)
    .map((item) => `${item.sender === "assistant" ? "Assistant" : "User"}: ${item.text}`)
    .join("\n");

  return [
    CHAT_SYSTEM_PROMPT,
    rolePrompt(params.role),
    `Current role: ${params.role}`,
    `Live summary: ${params.liveSummary}`,
    recent ? `Conversation:\n${recent}` : "Conversation: (none)",
    `Current question: ${params.question}`,
  ].join("\n\n");
}

function withApiKey(url, apiKey) {
  const hasQuery = url.includes("?");
  const separator = hasQuery ? "&" : "?";
  return `${url}${separator}key=${encodeURIComponent(apiKey)}`;
}

function parseGeminiMessage(data) {
  return data?.candidates?.[0]?.content?.parts?.map((part) => part?.text || "").join(" ").trim();
}

function getGeminiGenerateEndpoint(apiKey, modelName) {
  const model = String(modelName || "gemini-1.5-flash").replace(/^models\//, "");
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  return withApiKey(url, apiKey);
}

async function callGeminiGenerate(params, apiKey, modelName) {
  const endpoint = getGeminiGenerateEndpoint(apiKey, modelName);

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: buildPromptText(params) }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 400,
      },
    }),
  });

  const data = await response.json();
  const message = parseGeminiMessage(data);

  if (!response.ok || !message) {
    const errorText = data?.error?.message || "Gemini response failed.";
    return { ok: false, message: errorText, modelUsed: String(modelName || "") };
  }

  return { ok: true, message, modelUsed: String(modelName || "") };
}

async function discoverGeminiModel(apiKey) {
  const modelsEndpoint = withApiKey("https://generativelanguage.googleapis.com/v1beta/models", apiKey);
  const response = await fetch(modelsEndpoint, { method: "GET" });
  const data = await response.json();

  if (!response.ok || !Array.isArray(data?.models)) {
    return null;
  }

  const eligible = data.models.filter((model) =>
    Array.isArray(model?.supportedGenerationMethods) &&
    model.supportedGenerationMethods.includes("generateContent"),
  );

  if (eligible.length === 0) {
    return null;
  }

  const preference = [
    "models/gemini-2.0-flash",
    "models/gemini-1.5-flash",
    "models/gemini-1.5-pro",
    "models/gemini-pro",
  ];

  for (const target of preference) {
    const found = eligible.find((item) => item.name === target);
    if (found) {
      return found.name;
    }
  }

  return eligible[0].name;
}

async function requestOpenAi(params, apiKey) {
  const endpoint = process.env.LLM_OPENAI_API_URL || process.env.LLM_API_URL || "https://api.openai.com/v1/chat/completions";
  const model = process.env.LLM_OPENAI_MODEL || process.env.LLM_MODEL || "gpt-4o-mini";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 400,
      messages: [
        { role: "system", content: CHAT_SYSTEM_PROMPT },
        {
          role: "system",
          content: `Current role: ${params.role}. Live summary: ${params.liveSummary}`,
        },
        {
          role: "system",
          content: rolePrompt(params.role),
        },
        ...params.recentMessages.slice(-8).map((item) => ({
          role: item.sender === "assistant" ? "assistant" : "user",
          content: item.text,
        })),
        { role: "user", content: params.question },
      ],
    }),
  });

  const data = await response.json();
  const message = data?.choices?.[0]?.message?.content;

  if (!response.ok || !message) {
    const errorText = data?.error?.message || "Remote AI response failed.";
    return { ok: false, message: errorText, source: "local-fallback" };
  }

  return {
    ok: true,
    message: String(message).trim(),
    source: "remote-ai",
    citations: citationsForQuestion(params.question),
  };
}

async function requestGemini(params, apiKey) {
  const configuredModel = process.env.LLM_GEMINI_MODEL || process.env.LLM_MODEL || "gemini-1.5-flash";
  const firstAttempt = await callGeminiGenerate(params, apiKey, configuredModel);

  if (!firstAttempt.ok) {
    const msg = String(firstAttempt.message || "").toLowerCase();
    const shouldRetryWithDiscovery =
      msg.includes("not found") ||
      msg.includes("not supported") ||
      msg.includes("listmodels");

    if (shouldRetryWithDiscovery) {
      const discovered = await discoverGeminiModel(apiKey);
      if (discovered) {
        const secondAttempt = await callGeminiGenerate(params, apiKey, discovered);
        if (secondAttempt.ok) {
          return {
            ok: true,
            message: secondAttempt.message,
            source: "remote-ai",
            citations: citationsForQuestion(params.question),
          };
        }

        return {
          ok: false,
          message: `Configured model '${configuredModel}' failed, discovered '${discovered}' also failed: ${secondAttempt.message}`,
          source: "local-fallback",
        };
      }
    }

    return { ok: false, message: firstAttempt.message, source: "local-fallback" };
  }

  return {
    ok: true,
    message: firstAttempt.message,
    source: "remote-ai",
    citations: citationsForQuestion(params.question),
  };
}

async function requestRemoteLlm(params) {
  const { geminiKey, openAiKey } = resolveKeys();
  const providers = resolveProviderOrder();
  const errors = [];

  for (const provider of providers) {
    if (provider === "gemini") {
      if (!hasRealApiKey(geminiKey)) {
        errors.push("Gemini key missing");
        continue;
      }
      const result = await requestGemini(params, geminiKey);
      if (result.ok) {
        return result;
      }
      errors.push(`Gemini failed: ${result.message}`);
      continue;
    }

    if (!hasRealApiKey(openAiKey)) {
      errors.push("OpenAI key missing");
      continue;
    }
    const result = await requestOpenAi(params, openAiKey);
    if (result.ok) {
      return result;
    }
    errors.push(`OpenAI failed: ${result.message}`);
  }

  return {
    ok: false,
    message: errors.join(" | ") || "No AI provider available",
    source: "local-fallback",
  };
}

function createTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass,
    },
  });
}

app.post("/api/send-email", async (req, res) => {
  const { to, subject, text } = req.body || {};

  if (!to || !subject || !text) {
    return res.status(400).json({ ok: false, message: "Missing required fields: to, subject, text" });
  }

  const transporter = createTransporter();
  if (!transporter) {
    return res.status(500).json({
      ok: false,
      message: "SMTP credentials missing. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env",
    });
  }

  try {
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to,
      subject,
      text,
    });

    return res.json({ ok: true, message: `Email sent to ${to}` });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error instanceof Error ? error.message : "Unknown email send error",
    });
  }
});

app.post("/api/chat", async (req, res) => {
  const { question, role, liveSummary, recentMessages } = req.body || {};

  if (!question || typeof question !== "string") {
    return res.status(400).json({ ok: false, message: "Missing required field: question" });
  }

  const payload = {
    question,
    role: typeof role === "string" ? role : "general",
    liveSummary: typeof liveSummary === "string" ? liveSummary : "",
    recentMessages: Array.isArray(recentMessages) ? recentMessages : [],
  };

  try {
    const llmResult = await requestRemoteLlm(payload);
    if (llmResult.ok) {
      return res.json(llmResult);
    }

    return res.json({
      ok: true,
      source: "local-fallback",
      message:
        `Cloud AI unavailable (${llmResult.message}). Local assistant mode is active and still available in the app.`,
      citations: citationsForQuestion(question),
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      source: "local-fallback",
      message: error instanceof Error ? error.message : "Unknown chat API error",
    });
  }
});

app.get("/api/chat-health", (_req, res) => {
  const { geminiKey, openAiKey } = resolveKeys();
  const providerOrder = resolveProviderOrder();
  const geminiModel = process.env.LLM_GEMINI_MODEL || process.env.LLM_MODEL || "gemini-1.5-flash";
  const openAiModel = process.env.LLM_OPENAI_MODEL || process.env.LLM_MODEL || "gpt-4o-mini";
  const geminiEndpoint =
    process.env.LLM_GEMINI_API_URL ||
    process.env.LLM_API_URL ||
    `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`;
  const openAiEndpoint =
    process.env.LLM_OPENAI_API_URL ||
    process.env.LLM_API_URL ||
    "https://api.openai.com/v1/chat/completions";

  res.json({
    ok: true,
    service: "chat-api",
    providerSetting: normalizedProviderSetting(),
    providerOrder,
    configured: hasRealApiKey(geminiKey) || hasRealApiKey(openAiKey),
    providers: {
      gemini: {
        configured: hasRealApiKey(geminiKey),
        model: geminiModel,
        endpoint: geminiEndpoint,
      },
      openai: {
        configured: hasRealApiKey(openAiKey),
        model: openAiModel,
        endpoint: openAiEndpoint,
      },
    },
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "mail-server" });
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Mail server running at http://localhost:${port}`);
});
