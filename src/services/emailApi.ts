type EmailApiResult = {
  ok: boolean;
  message: string;
};

export async function sendEmailByApi(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<EmailApiResult> {
  try {
    const response = await fetch("/api/send-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    const data = (await response.json()) as { ok: boolean; message?: string };
    if (!response.ok || !data.ok) {
      return { ok: false, message: data.message ?? "Email API failed." };
    }

    return { ok: true, message: data.message ?? "Email sent." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Email API unreachable.",
    };
  }
}
