import { NextRequest } from "next/server";
import { getInternalBaseUrl, handleOptions, jsonError, jsonOk } from "../../_utils";

export const OPTIONS = handleOptions;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const conversationId = body.conversationId || crypto.randomUUID();
    const lastUserMsg = [...messages].reverse().find((m: any) => m.role === "user")?.text || "";

    const res = await fetch(`${getInternalBaseUrl()}/api/ai/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        message: lastUserMsg,
        messages,
        context: body.context || {},
        conversationId,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return jsonError(data?.error || "فشل الاتصال بالذكاء الاصطناعي", res.status);
    }

    const replyText =
      data?.reply || data?.message?.text || data?.text || data?.content || "تم استلام رسالتك بنجاح.";

    return jsonOk({
      conversationId,
      message: {
        id: crypto.randomUUID(),
        role: "agent",
        text: replyText,
        createdAt: new Date().toISOString(),
        ...(data?.plan ? { plan: data.plan } : {}),
      },
    });
  } catch (err: any) {
    return jsonError(err?.message || "حدث خطأ أثناء معالجة المحادثة", 500);
  }
}