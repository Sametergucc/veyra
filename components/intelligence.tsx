"use client";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  evidenceSchema,
  marketEvidence,
  type Evidence,
} from "@/lib/intelligence";
import type { PredictionMarket } from "@/lib/domain";
import { usePreferences } from "@/lib/preferences";
type Answer = { answer: string; mode: string; analyzedAt: string };
async function research(evidence: Evidence, question: string): Promise<Answer> {
  const res = await fetch("/api/intelligence", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ evidence, question }),
  });
  if (!res.ok) throw Error("Research request unavailable. Please retry.");
  return res.json();
}
export function Ask({
  e,
  label = "Ask Veyra",
}: {
  e: Evidence;
  label?: string;
}) {
  return (
    <a
      href="/assistant?context=selected"
      onClick={() =>
        sessionStorage.setItem("veyra:research", JSON.stringify(e))
      }
    >
      {label}
    </a>
  );
}
export function Intel({ e }: { e: Evidence }) {
  const [open, setOpen] = useState(false);
  const q = useQuery({
    queryKey: ["intelligence", e],
    queryFn: () => research(e, "Explain the evidence and risks"),
    enabled: open,
    staleTime: 30000,
    retry: false,
  });
  return (
    <section>
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        {open
          ? "Close analysis"
          : e.title === "CopyGuard assessment"
            ? "Explain CopyGuard"
            : "Market intelligence"}
      </button>{" "}
      <Ask e={e} />
      {open && (
        <div className="intelligence-detail">
          <p>
            {q.data?.mode ??
              (q.isFetching ? "Analyzing…" : "Rule-based snapshot")}{" "}
            · {e.quality} data
          </p>
          <p>{q.data?.answer ?? e.summary}</p>
          {(
            [
              "supporting",
              "opposing",
              "risks",
              "events",
              "observations",
              "missing",
            ] as const
          ).map((k) => (
            <p key={k}>
              <strong>{k}</strong> ·{" "}
              {e[k].join(" ") || "No verified evidence available."}
            </p>
          ))}
          <p>
            {e.source} · {e.network} · Observed {e.observedAt} · Analyzed{" "}
            {q.data?.analyzedAt ?? "pending"}
          </p>
          {q.error && <p role="alert">{q.error.message}</p>}
          <button disabled={q.isFetching} onClick={() => void q.refetch()}>
            Refresh analysis
          </button>
        </div>
      )}
    </section>
  );
}
export function Assistant({ configured }: { configured: boolean }) {
  const { mode } = usePreferences();
  const [id, setId] = useState(""),
    [input, setInput] = useState("");
  const [messages, setMessages] = useState<
    { question: string; reply: Answer; context: Evidence }[]
  >([]);
  const snapshot = useQuery({
    queryKey: ["selected-research"],
    queryFn: () => {
      if (!location.search.includes("context=selected")) return null;
      try {
        return evidenceSchema.parse(
          JSON.parse(sessionStorage.getItem("veyra:research") || "null"),
        );
      } catch {
        return null;
      }
    },
  });
  const selected = id ? null : snapshot.data;
  const markets = useQuery({
    queryKey: ["research-markets"],
    enabled: mode !== "mainnet-read-only",
    queryFn: async () => {
      const r = await fetch("/api/markets");
      if (!r.ok) throw Error("Market context unavailable");
      return (await r.json()).markets as PredictionMarket[];
    },
  });
  const m = markets.data?.find((m) => m.id === id) ?? markets.data?.[0];
  const e = selected ?? (m ? marketEvidence(m) : null);
  const chat = useMutation({
    mutationFn: ({
      context,
      question,
    }: {
      context: Evidence;
      question: string;
    }) => research(context, question),
    onSuccess: (reply, v) =>
      setMessages((old) => [...old.slice(-19), { ...v, reply }]),
  });
  function send(question: string) {
    if (e && question.trim() && !chat.isPending) {
      chat.mutate({ context: e, question: question.trim() });
      setInput("");
    }
  }
  if (mode === "mainnet-read-only")
    return <p>Select devnet to research protocol observations.</p>;
  return (
    <section className="research-room">
      <p className="provider-state">
        {configured
          ? "AI sağlayıcısı bağlı"
          : "Kural tabanlı araştırma · AI sağlayıcısı bağlı değil"}
      </p>
      <label>
        Araştırılacak piyasa
        <select
          value={selected ? "selected" : (m?.id ?? "")}
          onChange={(event) => {
            setId(event.target.value);
          }}
        >
          {selected && <option value="selected">{selected.title}</option>}
          {markets.data?.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </label>
      <div className="research-context"><small>Seçili piyasa</small><h2>{e?.title ?? "Piyasa bekleniyor"}</h2>{e && <small>{e.source} · {e.observedAt}</small>}</div>
      {markets.error && <p role="alert">{markets.error.message}</p>}
      <div className="research-history" aria-live="polite">{messages.map((msg, i) => (
        <article key={i}>
          <strong>{msg.question}</strong>
          <p>{msg.reply.answer}</p>
          <small>
            {msg.reply.mode} · {msg.context.source} · {msg.context.observedAt}
          </small>
        </article>
      ))}</div><div className="research-prompts">
      {[
        "What are the risks?",
        "What information is missing?",
        "Explain the available observations",
      ].map((q) => (
        <button disabled={!e || chat.isPending} key={q} onClick={() => send(q)}>
          {q === "What are the risks?" ? "Riskler" : q === "What information is missing?" ? "Eksik bilgiler" : "Verileri açıkla"}
        </button>
      ))}
      </div><form
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
      >
        <label>
          Sorun
          <input
            placeholder="Bu piyasa hakkında sor…" maxLength={400}
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
        </label>
        <button disabled={!e || chat.isPending || !input.trim()}>Gönder</button>
      </form>
      {chat.isPending && <p>Reading evidence…</p>}
      {chat.error && <p role="alert">{chat.error.message}</p>}
      {messages.length > 0 && <button disabled={chat.isPending} onClick={() => setMessages([])}>
        Sohbeti temizle
      </button>}
    </section>
  );
}

