"use client";

import React, { useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Instagram,
  Music2,
  Send,
  ShieldCheck,
  Youtube,
} from "lucide-react";
import type { ContentCard, Platform } from "@/lib/types";

interface PublishTabProps {
  cards: ContentCard[];
  initialCardId?: string | null;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

interface PostizStatus {
  connected: boolean;
  error?: string;
  integrations: { id: string; name?: string; providerIdentifier?: string }[];
}

export default function PublishTab({
  cards,
  initialCardId,
  onRefresh,
  onToast,
}: PublishTabProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialCardId ||
      cards.find((c) => c.stage === "ready")?.id ||
      cards[0]?.id ||
      ""
  );
  const [platforms, setPlatforms] = useState<Platform[]>([
    "youtube",
    "instagram",
    "tiktok",
  ]);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [scheduledFor, setScheduledFor] = useState(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setMinutes(0, 0, 0);
    return tomorrow.toISOString().slice(0, 16);
  });
  const [postiz, setPostiz] = useState<PostizStatus>({
    connected: false,
    integrations: [],
  });
  const [selectedIntegrations, setSelectedIntegrations] = useState<string[]>(
    []
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCardId) setSelectedId(initialCardId);
  }, [initialCardId]);

  useEffect(() => {
    fetch("/api/publish")
      .then((r) => r.json())
      .then((d: PostizStatus) => {
        setPostiz(d);
        if (d.integrations?.length) {
          setSelectedIntegrations(d.integrations.map((i) => i.id));
        }
      })
      .catch(() => {});
  }, []);

  const card = cards.find((c) => c.id === selectedId) || cards[0] || null;

  useEffect(() => {
    if (card) {
      setTitle(card.publishTitle || card.title);
      setCaption(
        card.publishCaption ||
          `${card.hook}\n\n#creator #youtube #reels #tiktok`
      );
      setPlatforms(card.platforms);
      if (card.scheduledFor) {
        setScheduledFor(card.scheduledFor.slice(0, 16));
      }
      setError(null);
    }
  }, [card?.id]);

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const handleSchedule = async (mode: "local" | "postiz") => {
    if (!card) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId: card.id,
          platforms,
          scheduledFor: new Date(scheduledFor).toISOString(),
          publishTitle: title,
          publishCaption: caption,
          mode,
          postizIntegrationIds: selectedIntegrations,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Scheduling failed");
      await onRefresh();
      onToast(
        mode === "postiz"
          ? "Scheduled live via Postiz!"
          : "Added to your local publishing calendar!"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to schedule");
    } finally {
      setSubmitting(false);
    }
  };

  const scheduledCards = cards
    .filter((c) => c.stage === "scheduled" || c.scheduledFor)
    .sort((a, b) =>
      (a.scheduledFor || "").localeCompare(b.scheduledFor || "")
    );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Postiz Connection Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
          postiz.connected
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
            : "border-zinc-800 bg-[#121216] text-zinc-400"
        }`}
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          {postiz.connected ? (
            <span>
              <strong>Postiz Connected:</strong> {postiz.integrations.length}{" "}
              channel(s) ready for 1-click auto-publishing.
            </span>
          ) : (
            <span>
              <strong>Local Schedule Mode:</strong> Plan &amp; stage posts
              locally now. To enable 1-click auto-upload to YouTube, IG &amp;
              TikTok, paste your <strong>Postiz API URL &amp; Key</strong> in{" "}
              <em>Models &amp; Costs</em>.
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Composer */}
        <div className="hud-panel space-y-4 rounded-2xl p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Send className="h-4 w-4 text-cyan-400" /> Stage &amp; Schedule
            Post
          </h2>

          {card ? (
            <>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Content Card
                </label>
                <select
                  value={card.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 text-xs text-zinc-100"
                >
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.stage.toUpperCase()}] {c.title}{" "}
                      {c.renderedVideoPath ? "✓ Rendered" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">
                  Target Channels
                </label>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["youtube", "YouTube / Shorts", Youtube],
                      ["instagram", "Instagram Reels", Instagram],
                      ["tiktok", "TikTok", Music2],
                    ] as const
                  ).map(([id, label, Icon]) => {
                    const active = platforms.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => togglePlatform(id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-200"
                            : "border-zinc-800 bg-[#09090b] text-zinc-400"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" /> {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Video Title (YouTube / Cover)
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 text-xs text-zinc-100 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Caption &amp; Hashtags
                </label>
                <textarea
                  rows={5}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-[#09090b] p-3 text-xs leading-relaxed text-zinc-200 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Publish Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 text-xs text-zinc-100"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleSchedule("local")}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-700 disabled:opacity-50"
                  >
                    <Calendar className="h-3.5 w-3.5" /> Save to Local Calendar
                  </button>
                  <button
                    onClick={() => handleSchedule("postiz")}
                    disabled={submitting || !postiz.connected}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Push
                    to Postiz
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-zinc-500">No cards available.</p>
          )}
        </div>

        {/* Upcoming Queue */}
        <div className="hud-panel rounded-2xl p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Clock className="h-4 w-4 text-cyan-400" /> Scheduled Queue
          </h2>
          <div className="mt-3 space-y-3">
            {scheduledCards.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-600">
                No videos scheduled yet
              </div>
            ) : (
              scheduledCards.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-zinc-800 bg-[#0b0b0e] p-3"
                >
                  <div className="text-xs font-semibold text-zinc-100">
                    {c.publishTitle || c.title}
                  </div>
                  {c.scheduledFor && (
                    <div className="mt-1 font-mono text-[11px] text-sky-300">
                      {new Date(c.scheduledFor).toLocaleString()}
                    </div>
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-1 text-[10px] uppercase text-zinc-400">
                    {c.platforms.map((p) => (
                      <span key={p} className="rounded bg-zinc-800 px-1.5 py-0.5">
                        {p}
                      </span>
                    ))}
                    {c.postizPostId && (
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                        Postiz Synced
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
