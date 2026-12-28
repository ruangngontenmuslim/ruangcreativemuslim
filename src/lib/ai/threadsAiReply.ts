import { getGroqApiKey } from "@/lib/get-api-key";
import { callGroqChatCompletion, resolveGroqModel } from "@/lib/ai/geminiClient";
import { formatThreadsProductContextText } from "@/lib/ai/threadsProductContext";

export interface ThreadsRuleEvaluationInput {
  incomingText: string;
  fromUsername: string;
  rootPostText?: string | null;
  rule: {
    id: string;
    name: string;
    mode: string; // KEYWORD_ONLY | AI_ONLY | HYBRID
    keywords: string[];
    keywordMatchStyle: string;
    replyTemplates: string[];
    replyCtaUrl?: string | null;
    aiEnabled: boolean;
    aiPersona?: string | null;
    aiProductContext?: string | null;
    aiCtaLink?: string | null;
    aiTone?: string | null;
    aiModel?: string | null;
  };
  userGroqApiKey?: string | null;
}

export interface ThreadsRuleEvaluationResult {
  shouldReply: boolean;
  replyMode: "KEYWORD" | "AI" | "SKIPPED";
  replyText: string;
  reason: string;
  modelUsed?: string;
}

export function resolveThreadsSpintaxAndVars(
  template: string,
  fromUsername: string,
  ctaUrl?: string | null
): string {
  const cleanUser = fromUsername ? `@${fromUsername.replace(/^@+/, "")}` : "kak";
  const firstName = fromUsername ? fromUsername.replace(/^@+/, "") : "Kak";

  let text = (template || "")
    .replace(/@\{username\}/gi, cleanUser)
    .replace(/\{username\}/gi, cleanUser)
    .replace(/\{first_name\}/gi, firstName)
    .replace(/\{cta_link\}/gi, ctaUrl?.trim() || "");

  // Resolve spintax {opsi1|opsi2|opsi3}
  let guard = 0;
  const pattern = /\{([^{}|]+\|[^{}]+)\}/g;
  while (pattern.test(text) && guard < 10) {
    pattern.lastIndex = 0;
    text = text.replace(pattern, (_match, group: string) => {
      const parts = group
        .split("|")
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length === 0) return "";
      return parts[Math.floor(Math.random() * parts.length)];
    });
    guard++;
  }

  text = text.replace(/\s{2,}/g, " ").trim();

  if (ctaUrl && ctaUrl.trim() && !text.includes(ctaUrl.trim())) {
    const candidate = `${text}\n\n🔗 ${ctaUrl.trim()}`;
    if (candidate.length <= 500) {
      text = candidate;
    } else {
      const allowedBodyLen = Math.max(20, 500 - ctaUrl.trim().length - 6);
      text = `${text.slice(0, allowedBodyLen).trim()}...\n\n${ctaUrl.trim()}`;
    }
  }

  return text.slice(0, 500).trim();
}

export function matchThreadsKeywords(
  incomingText: string,
  keywords: string[],
  matchStyle: string = "Contains"
): boolean {
  const cleanKeywords = (keywords || [])
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  if (cleanKeywords.length === 0) return true;

  const text = (incomingText || "").trim().toLowerCase();
  if (!text) return false;

  const style = (matchStyle || "Contains").toLowerCase().trim();
  if (style === "match" || style === "exact") {
    return cleanKeywords.some((kw) => text === kw);
  }
  if (style === "starts with" || style === "startswith") {
    return cleanKeywords.some((kw) => text.startsWith(kw));
  }
  return cleanKeywords.some((kw) => text.includes(kw));
}

function stripMarkdown(raw: string): string {
  return (raw || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, "")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .trim();
}

export async function generateThreadsAiPublicReply(params: {
  incomingText: string;
  fromUsername: string;
  rootPostText?: string | null;
  aiPersona?: string | null;
  aiProductContext?: string | null;
  aiCtaLink?: string | null;
  aiTone?: string | null;
  aiModel?: string | null;
  userGroqApiKey?: string | null;
}): Promise<{ text: string; modelUsed: string }> {
  const apiKey = await getGroqApiKey(params.userGroqApiKey);
  if (!apiKey) {
    throw new Error(
      "API Key Groq belum dikonfigurasi. Tambahkan Groq API Key di menu Pengaturan agar balasan AI Threads berfungsi."
    );
  }

  const cleanHandle = params.fromUsername
    ? `@${params.fromUsername.replace(/^@+/, "")}`
    : "kak";
  const ctaLink = params.aiCtaLink?.trim() || "";
  const model = resolveGroqModel(params.aiModel || "openai/gpt-oss-120b");

  const formattedContext = formatThreadsProductContextText(params.aiProductContext);

  const systemPrompt = `Kamu adalah pemilik akun Threads (atau asisten AI pribadi mereka) yang membalas komentar publik di utas Threads secara NATURAL, manusiawi, singkat, dan membantu.

## IDENTITAS & GAYA BAHASA
- Gaya Bahasa: ${params.aiTone || "Ramah & Natural"}
- Persona Pemilik Akun: ${params.aiPersona?.trim() || "Kreator / pelaku bisnis digital Indonesia yang ramah, solutif, dan tidak kaku."}

## KONTEKS PRODUK / INFORMASI RESMI (STRICT GROUNDING)
${formattedContext || "Belum ada detail produk khusus. Jawab pertanyaan atau komentar secara hangat, relevan, dan informatif sesuai isi postingan."}
${ctaLink ? `- Link CTA Resmi (gunakan hanya jika user bertanya akses/link/detail atau relevan untuk mengarahkan): ${ctaLink}` : ""}

## ATURAN WAJIB BALASAN PUBLIK THREADS
1. MAKSIMAL 430 KARAKTER! Ingat batas keras API Meta Threads adalah 500 karakter untuk 1 balasan publik. Buat kalimat ringkas, padat, hangat (1 sampai 3 kalimat pendek saja).
2. Boleh menyapa user dengan ${cleanHandle} atau "kak" secara natural.
3. JANGAN pernah menggunakan format Markdown (**bold**, *italic*, heading #). Tulis teks polos saja layaknya komentar asli di HP.
4. DILARANG mengarang harga, fitur, atau janji di luar Konteks Produk Resmi di atas. Jika tidak tahu pasti, arahkan sopan ke link bio atau bilang akan dicek.
5. Jangan kaku atau terkesan spam bot. Balas konteks komentar dengan tulus.`;

  const userPrompt = `${
    params.rootPostText?.trim()
      ? `Isi Postingan Utama Thread:\n"${params.rootPostText.trim().slice(0, 600)}"\n\n`
      : ""
  }Komentar masuk dari ${cleanHandle}:\n"${params.incomingText.trim().slice(0, 500)}"\n\nBuat 1 balasan komentar publik Threads yang paling pas, natural, dan <= 430 karakter (teks biasa tanpa tanda kutip pembungkus).`;

  const rawReply = await callGroqChatCompletion({
    apiKey,
    model,
    systemPrompt,
    userPrompt,
    responseMimeType: "text/plain",
    temperature: 0.55,
  });

  const cleanReply = stripMarkdown(rawReply).replace(/^["']|["']$/g, "").trim();
  let finalReply = cleanReply;

  if (ctaLink && !finalReply.includes(ctaLink)) {
    const wantsLink = /\b(link|mana|mau|info|detail|harga|beli|daftar|caranya|cara|spill|akses)\b/i.test(
      params.incomingText
    );
    if (wantsLink && finalReply.length + ctaLink.length + 5 <= 500) {
      finalReply = `${finalReply}\n\n🔗 ${ctaLink}`;
    }
  }

  return {
    text: finalReply.slice(0, 500),
    modelUsed: model,
  };
}

export async function evaluateThreadsRuleResponse(
  input: ThreadsRuleEvaluationInput
): Promise<ThreadsRuleEvaluationResult> {
  const { incomingText, fromUsername, rootPostText, rule, userGroqApiKey } = input;
  const mode = (rule.mode || "HYBRID").toUpperCase();

  const hasKeywords = Array.isArray(rule.keywords) && rule.keywords.some((k) => k.trim().length > 0);
  const hasTemplates =
    Array.isArray(rule.replyTemplates) && rule.replyTemplates.some((t) => t.trim().length > 0);

  if (mode === "KEYWORD_ONLY" || mode === "HYBRID") {
    const matched = matchThreadsKeywords(incomingText, rule.keywords || [], rule.keywordMatchStyle);
    if (matched && hasTemplates) {
      const validTemplates = rule.replyTemplates.filter((t) => t.trim().length > 0);
      const chosen = validTemplates[Math.floor(Math.random() * validTemplates.length)];
      const formatted = resolveThreadsSpintaxAndVars(chosen, fromUsername, rule.replyCtaUrl);
      if (formatted) {
        return {
          shouldReply: true,
          replyMode: "KEYWORD",
          replyText: formatted,
          reason: hasKeywords
            ? `Kata kunci cocok (${rule.keywordMatchStyle}), dibalas dengan template cepat.`
            : "Semua komentar aktif, dibalas dengan template variasi.",
        };
      }
    }

    if (mode === "KEYWORD_ONLY") {
      return {
        shouldReply: false,
        replyMode: "SKIPPED",
        replyText: "",
        reason: matched
          ? "Kata kunci cocok tetapi belum ada isi balasan template."
          : "Komentar tidak cocok dengan kata kunci pada aturan Keyword.",
      };
    }
  }

  if (mode === "AI_ONLY" && rule.aiEnabled && hasKeywords) {
    const matched = matchThreadsKeywords(incomingText, rule.keywords || [], rule.keywordMatchStyle);
    if (!matched) {
      return {
        shouldReply: false,
        replyMode: "SKIPPED",
        replyText: "",
        reason: "Komentar tidak mengandung kata kunci pemicu untuk aturan AI ini.",
      };
    }
  }

  if ((mode === "AI_ONLY" || mode === "HYBRID") && rule.aiEnabled) {
    const aiResult = await generateThreadsAiPublicReply({
      incomingText,
      fromUsername,
      rootPostText,
      aiPersona: rule.aiPersona,
      aiProductContext: rule.aiProductContext,
      aiCtaLink: rule.aiCtaLink || rule.replyCtaUrl,
      aiTone: rule.aiTone,
      aiModel: rule.aiModel,
      userGroqApiKey,
    });

    return {
      shouldReply: true,
      replyMode: "AI",
      replyText: aiResult.text,
      reason:
        mode === "HYBRID"
          ? "Tidak cocok kata kunci spesifik, dibalas AI sesuai info produk."
          : hasKeywords
          ? "Kata kunci pemicu cocok, dibalas AI sesuai info produk."
          : "Semua komentar dibalas AI sesuai info produk.",
      modelUsed: aiResult.modelUsed,
    };
  }

  return {
    shouldReply: false,
    replyMode: "SKIPPED",
    replyText: "",
    reason: "AI Smart Reply dinonaktifkan dan tidak ada template keyword yang cocok.",
  };
}
