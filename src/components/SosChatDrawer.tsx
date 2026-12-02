import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, ExternalLink, MessageCircleHeart, Send, X } from "lucide-react";
import { COPY, OFFICIAL_SOS_URL } from "../i18n/translations";
import type { Language, SosChatMessage, SosChatResponse } from "../types/journey";

interface SosChatDrawerProps {
  lang: Language;
  isOpen: boolean;
  onToggle: (open: boolean) => void;
  compactTopOnMobile?: boolean;
}

export const SosChatDrawer: React.FC<SosChatDrawerProps> = ({
  lang,
  isOpen,
  onToggle,
  compactTopOnMobile = false,
}) => {
  const [messages, setMessages] = useState<SosChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages, isSending]);

  const sendMessage = async (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || isSending) return;

    const userMsg: SosChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed.slice(0, 600),
    };

    const nextHistory = [...messages, userMsg].slice(-10);
    setMessages(nextHistory);
    setDraft("");
    setErrorText(null);
    setIsSending(true);

    try {
      const res = await fetch("/api/sos-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        if (
          errPayload.error === "CHAT_API_KEY_INVALID" ||
          errPayload.error === "CHAT_UNAVAILABLE"
        ) {
          setErrorText(
            lang === "ar"
              ? "مفتاح Gemini غير مفعّل أو يحتاج مراجعة في Settings > Secrets. يمكنك دائمًا زيارة sosve.tn."
              : "La clé API Gemini nécessite une vérification dans Settings > Secrets. Vous pouvez consulter sosve.tn."
          );
        } else if (errPayload.error === "CHAT_QUOTA_EXCEEDED") {
          setErrorText(
            lang === "ar"
              ? "تم بلوغ الحد المؤقت للطلبات. يرجى المحاولة بعد قليل أو زيارة sosve.tn."
              : "Limite temporaire de requêtes atteinte. Réessayez dans un instant ou consultez sosve.tn."
          );
        } else {
          setErrorText(COPY.chat.errorMsg[lang]);
        }
        return;
      }

      const data = (await res.json()) as Partial<SosChatResponse>;
      if (typeof data.reply !== "string" || !data.reply.trim()) {
        setErrorText(COPY.chat.errorMsg[lang]);
        return;
      }

      const assistantMsg: SosChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply.trim(),
      };
      setMessages((prev) => [...prev, assistantMsg].slice(-12));
    } catch {
      setErrorText(COPY.chat.errorMsg[lang]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggle(true)}
          aria-label={COPY.chat.launcherLabel[lang]}
          className={`fixed z-30 inline-flex items-center gap-2 rounded-full bg-[#0E0868] hover:bg-[#0077CC] text-white font-semibold text-xs sm:text-sm px-4 sm:px-5 py-2.5 min-h-[44px] shadow-xl border border-white/20 transition-colors cursor-pointer whitespace-nowrap ${
            compactTopOnMobile
              ? "top-[108px] end-3 md:top-auto md:bottom-5 md:end-5"
              : "bottom-4 end-4 sm:bottom-5 sm:end-5"
          }`}
        >
          <MessageCircleHeart className="w-4 h-4 text-[#00AEEF] shrink-0" />
          <span>{COPY.chat.launcherLabel[lang]}</span>
        </button>
      )}

      {isOpen && (
        <aside
          aria-label={COPY.chat.title[lang]}
          className="fixed bottom-4 end-4 sm:bottom-5 sm:end-5 z-40 w-[calc(100vw-2rem)] sm:w-[400px] max-w-[420px] bg-white border border-[#0E0868]/15 rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-stage-enter"
        >
          {/* SOS Cyan Charter Drawer Header with Night Navy text */}
          <div className="bg-[#00AEEF] text-[#0E0868] px-5 py-3.5 flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-extrabold leading-snug">
                {COPY.chat.title[lang]}
              </div>
              <div className="text-[11px] font-semibold text-[#0E0868]/85 leading-snug">
                {COPY.chat.subtitle[lang]}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggle(false)}
              aria-label={lang === "ar" ? "إغلاق" : "Fermer"}
              className="w-8 h-8 rounded-full bg-white/30 hover:bg-white/55 text-[#0E0868] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Conversation Thread */}
          <div className="p-4 space-y-3 max-h-[330px] overflow-y-auto bg-[#F8FAFC]">
            {/* Grounded Welcome Message */}
            <div className="rounded-2xl bg-white border border-[#0E0868]/10 px-4 py-3 text-xs sm:text-sm text-[#232323] leading-relaxed">
              {COPY.chat.welcome[lang]}
            </div>

            {/* Starter Prompt Suggestions */}
            {messages.length === 0 && (
              <div className="space-y-2 pt-1">
                {COPY.chat.suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void sendMessage(item[lang])}
                    className="w-full text-start rounded-2xl border border-[#0077CC]/25 bg-white hover:bg-[#F0F9FF] text-[#0E0868] text-xs font-semibold px-3.5 py-2.5 transition-colors cursor-pointer"
                  >
                    {item[lang]}
                  </button>
                ))}
              </div>
            )}

            {/* User & Assistant Messages (safe text bindings only) */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === "user"
                      ? "bg-[#0077CC] text-white"
                      : "bg-white border border-[#0E0868]/10 text-[#232323]"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="rounded-2xl bg-white border border-[#00AEEF]/30 px-4 py-2.5 text-xs text-[#0077CC] font-semibold">
                {COPY.chat.thinking[lang]}
              </div>
            )}

            {errorText && (
              <div className="rounded-2xl bg-[#FFF5F7] border border-[#C82A45]/30 px-3.5 py-2.5 text-xs text-[#0E0868] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-[#C82A45] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p>{errorText}</p>
                  <a
                    href={OFFICIAL_SOS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#0077CC] hover:underline"
                  >
                    <span>sosve.tn</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(draft);
            }}
            className="p-3 bg-white border-t border-[#0E0868]/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={600}
              disabled={isSending}
              placeholder={COPY.chat.placeholder[lang]}
              className="flex-1 min-w-0 rounded-full border border-[#0E0868]/20 bg-[#F8FAFC] px-4 py-2 text-xs sm:text-sm text-[#232323] placeholder:text-[#232323]/45 focus:outline-none focus:border-[#00AEEF]"
            />
            <button
              type="submit"
              disabled={isSending || !draft.trim()}
              aria-label={COPY.chat.sendBtn[lang]}
              className="inline-flex items-center justify-center rounded-full bg-[#0077CC] hover:bg-[#0062A8] disabled:opacity-45 text-white w-10 h-10 shrink-0 transition-colors cursor-pointer"
            >
              <Send className={`w-4 h-4 ${lang === "ar" ? "rotate-180" : ""}`} />
            </button>
          </form>
        </aside>
      )}
    </>
  );
};
