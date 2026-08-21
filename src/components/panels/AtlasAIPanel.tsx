"use client";
import { useEffect, useRef, useState } from "react";
import { Sparkles, X, Send, AlertCircle } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { getCountryByNumericId } from "@/data/countries";
import { dataProvider } from "@/lib/data-provider";
import { Button } from "@/components/ui/button";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export function AtlasAIPanel() {
  const closePanel = useAppStore((s) => s.closePanel);
  const countryId = useAppStore((s) => s.selectedCountryId);
  const cityId = useAppStore((s) => s.selectedCityId);
  const eventId = useAppStore((s) => s.selectedEventId);
  const year = useAppStore((s) => s.year);
  const historyMode = useAppStore((s) => s.historyMode);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [notConfigured, setNotConfigured] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const country = countryId ? getCountryByNumericId(countryId) : undefined;
  const city = cityId ? dataProvider.getCity(cityId) : undefined;
  const event = eventId ? dataProvider.getEvent(eventId) : undefined;

  const contextLabel = event
    ? `${event.title} (${event.year})`
    : city
      ? city.name
      : country
        ? `${country.flagEmoji} ${country.name}${historyMode ? ` · ${year < 0 ? `${-year} BC` : year}` : ""}`
        : historyMode
          ? `Year ${year < 0 ? `${-year} BC` : year}`
          : "Nothing selected yet";

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/atlas-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages,
          context: { countryId, cityId, eventId, year, historyMode },
        }),
      });

      if (!res.body) throw new Error("No response stream");

      const contentType = res.headers.get("Content-Type") || "";
      if (contentType.includes("application/json")) {
        const data = await res.json();
        if (data.error) {
          setNotConfigured(true);
          setMessages((prev) => [...prev, { role: "assistant", content: data.error }]);
          setLoading(false);
          return;
        }
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assistantText += decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: "assistant", content: assistantText };
          return copy;
        });
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Something went wrong reaching Atlas AI. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-400" />
            <h2 className="text-lg font-semibold text-white">Atlas AI</h2>
          </div>
          <p className="mt-0.5 text-xs text-neutral-500">Context: {contextLabel}</p>
        </div>
        <Button size="icon" variant="ghost" onClick={closePanel} aria-label="Close panel">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-none">
        <div className="space-y-3 p-4">
          {messages.length === 0 && (
            <div className="rounded-lg border border-dashed border-white/15 p-4 text-sm text-neutral-400">
              Ask about the currently selected place, era, or event — e.g. &ldquo;Why did this region industrialize
              so quickly?&rdquo; or &ldquo;What was happening here in this period?&rdquo;
              <div className="mt-3 flex items-start gap-2 text-xs text-neutral-500">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Atlas AI avoids confidently fabricating facts, but always double-check anything important.
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={
                m.role === "user"
                  ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-sky-500/90 px-3.5 py-2 text-sm text-white"
                  : "mr-auto max-w-[90%] rounded-2xl rounded-bl-sm bg-white/8 px-3.5 py-2 text-sm text-neutral-100 whitespace-pre-wrap"
              }
            >
              {m.content || (loading && i === messages.length - 1 ? "…" : "")}
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10 p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={notConfigured || loading}
            placeholder={notConfigured ? "Atlas AI is not configured" : "Ask Atlas AI…"}
            className="flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus-visible:ring-2 focus-visible:ring-sky-400/60 disabled:opacity-50"
          />
          <Button type="submit" size="icon" className="rounded-full" disabled={notConfigured || loading || !input.trim()} aria-label="Send message">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
