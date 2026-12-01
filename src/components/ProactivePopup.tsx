"use client";

import React, { useState } from "react";
import { Mail, RefreshCw, Send, Sparkles, X } from "lucide-react";
import { AgentAvatar } from "./AgentAvatar";
import type { AlertReplyOption, ProactiveAlert } from "@/lib/types";

interface ProactivePopupProps {
  alert: ProactiveAlert;
  gmailConfigured: boolean;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export default function ProactivePopup({
  alert,
  gmailConfigured,
  onRefresh,
  onToast,
  onClose,
}: ProactivePopupProps) {
  const [selectedOpt, setSelectedOpt] = useState<AlertReplyOption | null>(null);
  const [subjectDraft, setSubjectDraft] = useState("");
  const [bodyDraft, setBodyDraft] = useState("");
  const [sending, setSending] = useState(false);

  const pickOption = (opt: AlertReplyOption) => {
    setSelectedOpt(opt);
    setSubjectDraft(opt.subject);
    setBodyDraft(opt.body);
  };

  const handleDismiss = async () => {
    await fetch("/api/proactive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "dismiss", alertId: alert.id }),
    });
    await onRefresh();
    onClose();
  };

  const handleSendViaGmail = async () => {
    if (!alert.fromEmail || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/proactive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply",
          alertId: alert.id,
          toEmail: alert.fromEmail,
          subject: subjectDraft,
          body: bodyDraft,
          inReplyTo: alert.emailMessageId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Send failed");
      await onRefresh();
      onToast(`Reply sent to ${alert.fromName || alert.fromEmail}!`);
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not send email");
    } finally {
      setSending(false);
    }
  };

  const handleMarkMailto = async () => {
    await fetch("/api/proactive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark-replied", alertId: alert.id }),
    });
    await onRefresh();
    onToast("Opened in Apple Mail & marked replied");
    onClose();
  };

  return (
    <div className="hud-panel-active fixed bottom-5 right-5 z-50 w-[400px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl p-4 shadow-2xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <AgentAvatar persona="thumbnail" size={32} working />
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              <Sparkles className="h-3 w-3" /> Proactive Agent Ping
            </div>
            <h3 className="text-sm font-semibold text-white">{alert.title}</h3>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          title="Dismiss alert"
          className="rounded-lg p-1 text-slate-400 hover:bg-cyan-400/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Sender + Summary */}
      {alert.fromName && (
        <div className="mt-2.5 text-[11px] text-slate-400">
          From <span className="text-slate-200">{alert.fromName}</span>
          {alert.fromEmail ? ` (${alert.fromEmail})` : ""}
        </div>
      )}
      <p className="mt-1.5 text-xs leading-relaxed text-cyan-50/90">
        {alert.summary}
      </p>

      {/* Quick Reply Option Buttons */}
      <div className="mt-3 space-y-1.5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Pick a reply option:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {alert.options.map((opt) => {
            const active = selectedOpt?.id === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => pickOption(opt)}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                  active
                    ? "border-cyan-400 bg-cyan-400/20 text-white"
                    : "border-cyan-400/25 bg-[#061522] text-cyan-200 hover:border-cyan-400/60"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expanded Editable Draft */}
      {selectedOpt && (
        <div className="mt-3 space-y-2 rounded-xl border border-cyan-400/20 bg-[#040c14] p-3">
          <input
            value={subjectDraft}
            onChange={(e) => setSubjectDraft(e.target.value)}
            className="w-full rounded-md border border-cyan-400/15 bg-[#061420] px-2.5 py-1 text-xs font-medium text-white outline-none focus:border-cyan-400/50"
          />
          <textarea
            rows={5}
            value={bodyDraft}
            onChange={(e) => setBodyDraft(e.target.value)}
            className="w-full rounded-md border border-cyan-400/15 bg-[#061420] p-2.5 text-xs leading-relaxed text-slate-200 outline-none focus:border-cyan-400/50"
          />
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {alert.fromEmail && (
              <a
                href={`mailto:${encodeURIComponent(
                  alert.fromEmail
                )}?subject=${encodeURIComponent(
                  subjectDraft
                )}&body=${encodeURIComponent(bodyDraft)}`}
                onClick={handleMarkMailto}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/25 bg-[#071826] px-2.5 py-1.5 text-[11px] font-medium text-cyan-100 hover:border-cyan-400/50"
              >
                <Mail className="h-3 w-3" /> Open in Mail
              </a>
            )}
            {gmailConfigured && alert.fromEmail && (
              <button
                onClick={handleSendViaGmail}
                disabled={sending}
                className="hud-cta inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold disabled:opacity-40"
              >
                {sending ? (
                  <RefreshCw className="h-3 w-3 animate-spin" />
                ) : (
                  <Send className="h-3 w-3" />
                )}
                Send via Gmail
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
