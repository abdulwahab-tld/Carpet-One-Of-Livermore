"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ShowroomUIMessage } from "@/lib/ai/assistant";
import {
  canHoverFine,
  gsap,
  prefersReducedMotion,
  quickScale,
  useGSAP,
} from "@/components/gsap-setup";
import { business } from "@/lib/site";

const suggestions = [
  "What are your hours?",
  "What flooring do you offer?",
  "I'd like to book a showroom visit.",
];

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 4.75c-4.1 0-7.4 2.72-7.4 6.07 0 1.9 1.1 3.58 2.82 4.7-.1.86-.48 2.02-1.5 3.18 1.78-.42 3.08-1.28 3.78-1.9.73.17 1.5.26 2.3.26 4.1 0 7.4-2.72 7.4-6.07S16.1 4.75 12 4.75Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 7l10 10M17 7 7 17"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SendIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.2 12.2 18.5 5.7c.7-.3 1.4.4 1.1 1.1L13.1 20c-.3.7-1.3.6-1.5-.2l-1.4-5.4-5.4-1.4c-.8-.2-.9-1.2-.2-1.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChatWidget() {
  const titleId = useId();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat" }),
    [],
  );
  const { messages, sendMessage, status, error, stop } = useChat<ShowroomUIMessage>({
    transport,
  });
  const busy = status === "submitted" || status === "streaming";

  useGSAP(
    () => {
      const button = launcherRef.current;
      if (!button || !canHoverFine()) return;
      const scale = quickScale(button, { duration: 0.32, ease: "power2.out" });
      const enter = () => {
        scale(1.08);
        gsap.to(button, {
          boxShadow: "0 14px 32px rgba(92, 64, 51, 0.4)",
          duration: 0.32,
          ease: "power2.out",
          overwrite: "auto",
        });
      };
      const leave = () => {
        scale(1);
        gsap.to(button, {
          boxShadow: "0 10px 24px rgba(92, 64, 51, 0.28)",
          duration: 0.32,
          ease: "power2.out",
          overwrite: "auto",
        });
      };
      button.addEventListener("mouseenter", enter);
      button.addEventListener("mouseleave", leave);
      return () => {
        button.removeEventListener("mouseenter", enter);
        button.removeEventListener("mouseleave", leave);
      };
    },
    { scope: rootRef, dependencies: [open], revertOnUpdate: true },
  );

  useGSAP(
    () => {
      const panel = panelRef.current;
      if (!panel || !open) return;
      if (prefersReducedMotion()) {
        gsap.set(panel, { opacity: 1, y: 0, scale: 1 });
        return;
      }
      gsap.fromTo(
        panel,
        { opacity: 0, y: 18, scale: 0.96, transformOrigin: "bottom right" },
        { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "power3.out" },
      );
      const chips = panel.querySelectorAll("[data-chat-chip]");
      if (chips.length) {
        gsap.fromTo(
          chips,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, delay: 0.12, ease: "power2.out" },
        );
      }
    },
    { scope: rootRef, dependencies: [open], revertOnUpdate: true },
  );

  useGSAP(
    () => {
      const log = logRef.current;
      if (!log || !open || prefersReducedMotion()) return;
      const bubbles = log.querySelectorAll("[data-chat-bubble]");
      const last = bubbles[bubbles.length - 1];
      if (!last) return;
      gsap.fromTo(
        last,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.28, ease: "power2.out" },
      );
    },
    { scope: rootRef, dependencies: [messages.length, open], revertOnUpdate: false },
  );

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) launcherRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    log.scrollTop = log.scrollHeight;
  }, [messages, busy, open]);

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    void sendMessage({ text: trimmed });
    setInput("");
  }

  return (
    <div ref={rootRef} className="pointer-events-none fixed inset-0 z-[60]">
      {open ? (
        <section
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="pointer-events-auto absolute right-4 bottom-[5.25rem] flex max-h-[min(34rem,calc(100dvh-7rem))] w-[min(24.5rem,calc(100vw-2rem))] flex-col overflow-hidden border border-walnut/15 bg-cream shadow-[0_18px_50px_-18px_rgba(28,25,22,0.45)] sm:right-5 sm:bottom-[5.5rem]"
        >
          <div className="h-1 bg-gradient-to-r from-brass via-brass-deep to-walnut" />
          <header className="relative overflow-hidden bg-walnut px-4 py-4 text-plaster">
            <div
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                background:
                  "radial-gradient(ellipse at 0% 0%, rgba(154,123,79,0.55), transparent 55%)",
              }}
            />
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-[1.65rem] leading-none tracking-tight" id={titleId}>
                  {business.name}
                </p>
                <p className="mt-1.5 flex items-center gap-2 text-[0.7rem] tracking-[0.14em] text-sand uppercase">
                  <span className="inline-block h-1.5 w-1.5 bg-brass" aria-hidden="true" />
                  Showroom assistant
                </p>
              </div>
              <button
                type="button"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-plaster/20 text-plaster transition hover:border-brass hover:bg-plaster/10"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div
            ref={logRef}
            className="flex min-h-52 flex-1 flex-col gap-3 overflow-y-auto bg-[linear-gradient(180deg,#faf7f2_0%,#f4efe8_100%)] px-4 py-4"
          >
            {messages.length === 0 ? (
              <div className="flex flex-col gap-3">
                <div className="border border-sand bg-cream/80 px-3.5 py-3">
                  <p className="font-display text-xl leading-snug text-ink">
                    Welcome to the showroom.
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone">
                    Ask about Bioplanks, carpet tile, hours, or book a visit.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      data-chat-chip
                      className="border border-ink/10 bg-cream px-3.5 py-2.5 text-left text-sm text-ink transition hover:border-brass hover:bg-plaster"
                      onClick={() => submit(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  data-chat-bubble
                  className={
                    message.role === "user"
                      ? "ml-8 border border-walnut/20 bg-walnut px-3.5 py-2.5 text-sm leading-relaxed text-plaster shadow-sm"
                      : "mr-6 border border-sand bg-cream px-3.5 py-2.5 text-sm leading-relaxed text-ink shadow-sm"
                  }
                >
                  {message.role === "assistant" ? (
                    <p className="mb-1.5 text-[0.65rem] tracking-[0.12em] text-brass-deep uppercase">
                      Assistant
                    </p>
                  ) : null}
                  {message.parts.map((part, index) => {
                    if (part.type === "text") {
                      return (
                        <p key={index} className="whitespace-pre-wrap">
                          {part.text}
                        </p>
                      );
                    }
                    if (
                      part.type !== "tool-getShowroomInfo" &&
                      part.type !== "tool-listOpenSlots" &&
                      part.type !== "tool-bookVisit"
                    ) {
                      return null;
                    }
                    if (part.state === "output-error") {
                      return (
                        <p key={index} className="text-stone">
                          That lookup did not finish. Call {business.phoneDisplay}.
                        </p>
                      );
                    }
                    if (part.state === "output-available") return null;
                    return (
                      <p key={index} className="text-stone">
                        Checking the showroom schedule…
                      </p>
                    );
                  })}
                </div>
              ))
            )}
            {busy ? (
              <p className="flex items-center gap-2 text-xs tracking-wide text-stone">
                <span className="inline-block h-1.5 w-1.5 animate-pulse bg-brass" aria-hidden="true" />
                One moment…
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="border border-walnut/20 bg-cream px-3 py-2 text-sm text-ink">
                {error.message?.includes("GOOGLE_GENERATIVE_AI_API_KEY") ||
                error.message?.includes("Google AI")
                  ? error.message
                  : `Something went wrong. Call ${business.phoneDisplay} or email ${business.email}.`}
              </p>
            ) : null}
          </div>

          <form
            className="border-t border-sand bg-cream p-3"
            onSubmit={(event) => {
              event.preventDefault();
              submit(input);
            }}
          >
            <label className="sr-only" htmlFor={`${panelId}-input`}>
              Message the showroom assistant
            </label>
            <div className="border border-ink/12 bg-plaster focus-within:border-brass">
              <textarea
                id={`${panelId}-input`}
                ref={inputRef}
                rows={2}
                value={input}
                maxLength={2000}
                placeholder="Ask about flooring or a visit"
                className="w-full resize-none bg-transparent px-3 py-2.5 text-sm text-ink outline-none placeholder:text-stone/70"
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    submit(input);
                  }
                }}
              />
              <div className="flex items-center justify-between gap-3 border-t border-ink/8 px-2 py-2">
                {busy ? (
                  <button
                    type="button"
                    className="px-2 text-sm text-stone transition hover:text-ink"
                    onClick={() => stop()}
                  >
                    Stop
                  </button>
                ) : (
                  <span className="px-2 text-[0.7rem] tracking-[0.08em] text-stone uppercase">
                    Mon–Sat · 10–5
                  </span>
                )}
                <button
                  type="submit"
                  disabled={busy || input.trim().length === 0}
                  className="inline-flex items-center gap-2 bg-walnut px-3.5 py-2 text-sm text-plaster transition hover:bg-brass-deep disabled:opacity-45"
                >
                  Send
                  <SendIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </form>
        </section>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        className="pointer-events-auto absolute right-4 bottom-4 flex h-14 w-14 items-center justify-center rounded-full bg-walnut text-plaster shadow-[0_10px_24px_rgba(92,64,51,0.28)] sm:right-5 sm:bottom-5 sm:h-[58px] sm:w-[58px]"
        aria-label={open ? "Close chat" : "Chat with us"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? (
          <CloseIcon className="h-[22px] w-[22px]" />
        ) : (
          <ChatIcon className="h-[24px] w-[24px]" />
        )}
      </button>
    </div>
  );
}
