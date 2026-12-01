"use client";

import React, { useState } from "react";
import {
  Bell,
  CheckCircle2,
  Instagram,
  Mail,
  Music2,
  Plug,
  RefreshCw,
  Send,
  Sparkles,
  Youtube,
} from "lucide-react";
import type { SettingsConfig } from "@/lib/types";

interface PluginsTabProps {
  settings: SettingsConfig;
  onSave: (next: SettingsConfig) => Promise<void>;
  onCheckGmail: () => Promise<void>;
  onSimulateAlert: () => Promise<void>;
  checkingInbox: boolean;
  simulatingAlert: boolean;
}

type PluginKey = "gmail" | "instagram" | "youtube" | "tiktok" | "telegram" | "postiz";

export default function PluginsTab({
  settings,
  onSave,
  onCheckGmail,
  onSimulateAlert,
  checkingInbox,
  simulatingAlert,
}: PluginsTabProps) {
  const [draft, setDraft] = useState<SettingsConfig>(settings);
  const [expanded, setExpanded] = useState<PluginKey>("gmail");
  const [saving, setSaving] = useState(false);
  const [igSyncing, setIgSyncing] = useState(false);
  const [igLive, setIgLive] = useState<{
    connected: boolean;
    error?: string;
    profile?: {
      username: string;
      name?: string;
      followersCount?: number;
      followsCount?: number;
      mediaCount?: number;
      accountType?: string;
    };
    media: {
      id: string;
      caption?: string;
      mediaType?: string;
      permalink?: string;
      likeCount?: number;
      commentsCount?: number;
      timestamp?: string;
    }[];
  } | null>(null);

  const [ttSyncing, setTtSyncing] = useState(false);
  const [ttConnecting, setTtConnecting] = useState(false);
  const [ttLive, setTtLive] = useState<{
    connected: boolean;
    error?: string;
    profile?: {
      displayName: string;
      followerCount?: number;
      followingCount?: number;
      likesCount?: number;
      videoCount?: number;
    };
    videos: {
      id: string;
      title?: string;
      description?: string;
      shareUrl?: string;
      viewCount?: number;
      likeCount?: number;
      commentCount?: number;
    }[];
  } | null>(null);

  const handleSyncInstagram = async () => {
    setIgSyncing(true);
    try {
      const res = await fetch("/api/plugins/instagram", { cache: "no-store" });
      const json = await res.json();
      setIgLive(json);
    } finally {
      setIgSyncing(false);
    }
  };

  const handleSyncTikTok = async () => {
    setTtSyncing(true);
    try {
      const res = await fetch("/api/plugins/tiktok", { cache: "no-store" });
      const json = await res.json();
      setTtLive(json);
    } finally {
      setTtSyncing(false);
    }
  };

  const handleConnectTikTok = async () => {
    setTtConnecting(true);
    try {
      await saveDraft(draft);
      const res = await fetch("/api/plugins/tiktok", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "auth_url" }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setTtLive({
          connected: false,
          videos: [],
          error: json.error || "Could not start TikTok OAuth login.",
        });
        return;
      }
      window.location.href = json.url;
    } finally {
      setTtConnecting(false);
    }
  };

  const saveDraft = async (next: SettingsConfig) => {
    setDraft(next);
    setSaving(true);
    try {
      await onSave(next);
    } finally {
      setSaving(false);
    }
  };

  const gmailConnected = Boolean(
    draft.proactive.gmailAddress && draft.proactive.gmailAppPassword
  );
  const igConnected = Boolean(draft.plugins.instagram.handle);
  const ytConnected = Boolean(draft.plugins.youtube.handle || draft.plugins.youtube.channelUrl);
  const ttConnected = Boolean(
    draft.plugins.tiktok.accessToken || draft.plugins.tiktok.handle
  );
  const tgConnected = Boolean(
    draft.proactive.telegramBotToken && draft.proactive.telegramChatId
  );
  const postizConnected = Boolean(draft.postizApiUrl && draft.postizApiKey);

  const cards: {
    id: PluginKey;
    name: string;
    tagline: string;
    connected: boolean;
    badge: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: "gmail",
      name: "Gmail",
      tagline: "Proactive brand deal watcher + 1-click AI replies (Mause-style)",
      connected: gmailConnected,
      badge: gmailConnected
        ? draft.proactive.enabled
          ? "Watching live"
          : "Linked"
        : "Not linked",
      icon: <Mail className="h-5 w-5 text-red-400" />,
      accent: "border-red-400/30 bg-red-500/10",
    },
    {
      id: "instagram",
      name: "Instagram",
      tagline: "Connect your Reels profile, captions & Graph API publishing",
      connected: igConnected,
      badge: igConnected ? `@${draft.plugins.instagram.handle.replace(/^@/, "")}` : "Not linked",
      icon: <Instagram className="h-5 w-5 text-pink-400" />,
      accent: "border-pink-400/30 bg-pink-500/10",
    },
    {
      id: "youtube",
      name: "YouTube",
      tagline: "Connect your channel for Shorts/Long-form analytics & uploads",
      connected: ytConnected,
      badge: ytConnected ? draft.plugins.youtube.handle || "Linked" : "Not linked",
      icon: <Youtube className="h-5 w-5 text-red-500" />,
      accent: "border-red-500/30 bg-red-500/10",
    },
    {
      id: "tiktok",
      name: "TikTok",
      tagline: "Connect your TikTok handle & auto-posting token",
      connected: ttConnected,
      badge: ttConnected ? `@${draft.plugins.tiktok.handle.replace(/^@/, "")}` : "Not linked",
      icon: <Music2 className="h-5 w-5 text-cyan-300" />,
      accent: "border-cyan-400/30 bg-cyan-500/10",
    },
    {
      id: "telegram",
      name: "Telegram Alerts",
      tagline: "Proactive phone pings whenever a brand partnership lands",
      connected: tgConnected,
      badge: tgConnected ? "Active" : "Optional",
      icon: <Send className="h-5 w-5 text-sky-400" />,
      accent: "border-sky-400/30 bg-sky-500/10",
    },
    {
      id: "postiz",
      name: "Postiz Bridge",
      tagline: "1-key auto-publishing to YouTube, Instagram & TikTok",
      connected: postizConnected,
      badge: postizConnected ? "Connected" : "Optional",
      icon: <Plug className="h-5 w-5 text-emerald-400" />,
      accent: "border-emerald-400/30 bg-emerald-500/10",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">
            Plugins &amp; Connected Accounts
          </h1>
          <p className="text-xs text-slate-400">
            Link Gmail, Instagram, YouTube, and TikTok once—stored 100% locally
            on your Mac so your agents can watch, draft, and publish for you.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSimulateAlert}
            disabled={simulatingAlert}
            className="inline-flex items-center gap-1.5 rounded-lg border border-pink-400/35 bg-pink-500/10 px-3 py-1.5 text-xs font-medium text-pink-200 hover:bg-pink-500/20 disabled:opacity-50"
          >
            {simulatingAlert ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Test Brand Deal Ping
          </button>
          <button
            type="button"
            onClick={onCheckGmail}
            disabled={checkingInbox}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checkingInbox ? "animate-spin" : ""}`}
            />
            Check Gmail Now
          </button>
        </div>
      </div>

      {/* Plugin Cards Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const active = expanded === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setExpanded(c.id)}
              className={`flex flex-col justify-between rounded-2xl p-4 text-left transition ${
                active ? "hud-panel-active" : "hud-panel hover:border-cyan-400/40"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border ${c.accent}`}
                >
                  {c.icon}
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    c.connected
                      ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                      : "border border-slate-700 bg-slate-800/70 text-slate-400"
                  }`}
                >
                  {c.connected && <CheckCircle2 className="h-3 w-3" />}
                  {c.badge}
                </span>
              </div>
              <div className="mt-3">
                <div className="text-sm font-semibold text-white">{c.name}</div>
                <div className="mt-0.5 text-xs text-slate-400">{c.tagline}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Plugin Configuration Panel */}
      <div className="hud-panel rounded-2xl p-5">
        {expanded === "gmail" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Bell className="h-4 w-4 text-cyan-400" /> Gmail Proactive
                  Watcher Plugin
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Watches unread emails for sponsorships &amp; partnerships,
                  drafts 3 replies from your rate card, and pings you on Mac
                  automatically.
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-cyan-400/25 bg-[#061420] px-3 py-1.5 text-xs text-cyan-100">
                <input
                  type="checkbox"
                  checked={draft.proactive.enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      proactive: {
                        ...draft.proactive,
                        enabled: e.target.checked,
                      },
                    })
                  }
                  className="accent-cyan-400"
                />
                Auto-Watch Enabled
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Gmail Address
                </label>
                <input
                  value={draft.proactive.gmailAddress}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      proactive: {
                        ...draft.proactive,
                        gmailAddress: e.target.value,
                      },
                    })
                  }
                  placeholder="you@gmail.com"
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Google App Password (16 chars ·{" "}
                  <a
                    href="https://myaccount.google.com/apppasswords"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-300 underline"
                  >
                    create in 20s
                  </a>
                  )
                </label>
                <input
                  type="password"
                  value={draft.proactive.gmailAppPassword}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      proactive: {
                        ...draft.proactive,
                        gmailAppPassword: e.target.value,
                      },
                    })
                  }
                  placeholder="xxxx xxxx xxxx xxxx"
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <label className="flex items-center gap-2">
                  <span>Poll every</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={draft.proactive.pollIntervalMin}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        proactive: {
                          ...draft.proactive,
                          pollIntervalMin: Number(e.target.value) || 5,
                        },
                      })
                    }
                    className="w-14 rounded-md border border-cyan-400/20 bg-[#040c14] px-2 py-1 text-center text-xs text-white"
                  />
                  <span>min</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft.proactive.macNotifications}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        proactive: {
                          ...draft.proactive,
                          macNotifications: e.target.checked,
                        },
                      })
                    }
                    className="accent-cyan-400"
                  />
                  Mac Desktop Notifications
                </label>
              </div>
              <button
                type="button"
                onClick={() => saveDraft(draft)}
                disabled={saving}
                className="hud-cta rounded-xl px-5 py-2 text-xs font-semibold"
              >
                {saving ? "Saving..." : "Connect & Save Gmail"}
              </button>
            </div>
          </div>
        )}

        {expanded === "instagram" && (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-white">
              Instagram Plugin
            </h2>
            <p className="text-xs text-slate-400">
              Link your Instagram handle (and optional Meta Graph API token for
              direct Reels auto-publishing, or use Postiz Bridge for 1-click
              OAuth).
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Instagram Handle
                </label>
                <input
                  value={draft.plugins.instagram.handle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plugins: {
                        ...draft.plugins,
                        instagram: {
                          ...draft.plugins.instagram,
                          handle: e.target.value,
                          connected: Boolean(e.target.value.trim()),
                        },
                      },
                    })
                  }
                  placeholder="@asklibz"
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Instagram Account ID (under username on Meta)
                </label>
                <input
                  value={draft.plugins.instagram.accountId}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plugins: {
                        ...draft.plugins,
                        instagram: {
                          ...draft.plugins.instagram,
                          accountId: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="e.g. 17841471469183639"
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Instagram Graph Access Token
                </label>
                <input
                  type="password"
                  value={draft.plugins.instagram.accessToken}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plugins: {
                        ...draft.plugins,
                        instagram: {
                          ...draft.plugins.instagram,
                          accessToken: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="EAA... or IGAA..."
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleSyncInstagram}
                disabled={igSyncing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-pink-400/35 bg-pink-500/10 px-4 py-2 text-xs font-semibold text-pink-200 hover:bg-pink-500/20 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${igSyncing ? "animate-spin" : ""}`}
                />
                {igSyncing ? "Syncing..." : "Test & Sync Live Profile"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await saveDraft(draft);
                  await handleSyncInstagram();
                }}
                disabled={saving}
                className="hud-cta rounded-xl px-5 py-2 text-xs font-semibold"
              >
                {saving ? "Saving..." : "Save & Sync Instagram"}
              </button>
            </div>

            {igLive && (
              <div className="mt-3 rounded-xl border border-cyan-400/20 bg-[#040c14] p-4">
                {igLive.error ? (
                  <div className="text-xs text-red-300">
                    Instagram API Error: {igLive.error}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          @{igLive.profile?.username}{" "}
                          {igLive.profile?.accountType && (
                            <span className="ml-1.5 rounded-full border border-pink-400/30 bg-pink-500/15 px-2 py-0.5 text-[10px] text-pink-200">
                              {igLive.profile.accountType}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {igLive.profile?.followersCount !== undefined
                            ? `${igLive.profile.followersCount.toLocaleString()} followers`
                            : "Connected"}{" "}
                          ·{" "}
                          {igLive.profile?.mediaCount !== undefined
                            ? `${igLive.profile.mediaCount} posts`
                            : `${igLive.media.length} recent items`}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Live API
                        Verified
                      </span>
                    </div>

                    {igLive.media.length > 0 && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {igLive.media.slice(0, 4).map((m) => (
                          <a
                            key={m.id}
                            href={m.permalink || "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-cyan-400/15 bg-[#061420] p-2.5 text-xs transition hover:border-cyan-400/45"
                          >
                            <div className="flex items-center justify-between text-[10px] text-cyan-300">
                              <span>{m.mediaType || "POST"}</span>
                              <span>
                                {m.likeCount !== undefined
                                  ? `${m.likeCount} likes`
                                  : ""}{" "}
                                {m.commentsCount !== undefined
                                  ? `· ${m.commentsCount} comments`
                                  : ""}
                              </span>
                            </div>
                            <div className="mt-1 line-clamp-2 text-slate-200">
                              {m.caption || "(No caption)"}
                            </div>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {expanded === "youtube" && (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-white">YouTube Plugin</h2>
            <p className="text-xs text-slate-400">
              Link your YouTube handle / channel URL so Scout &amp; Script know
              your exact channel context (and optional YouTube Data API key).
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  YouTube Handle
                </label>
                <input
                  value={draft.plugins.youtube.handle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plugins: {
                        ...draft.plugins,
                        youtube: {
                          ...draft.plugins.youtube,
                          handle: e.target.value,
                          connected: Boolean(e.target.value.trim()),
                        },
                      },
                    })
                  }
                  placeholder="@asklibz"
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Channel URL
                </label>
                <input
                  value={draft.plugins.youtube.channelUrl}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plugins: {
                        ...draft.plugins,
                        youtube: {
                          ...draft.plugins.youtube,
                          channelUrl: e.target.value,
                          connected: Boolean(
                            e.target.value.trim() || draft.plugins.youtube.handle
                          ),
                        },
                      },
                    })
                  }
                  placeholder="https://youtube.com/@asklibz"
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => saveDraft(draft)}
                disabled={saving}
                className="hud-cta rounded-xl px-5 py-2 text-xs font-semibold"
              >
                {saving ? "Saving..." : "Save YouTube Plugin"}
              </button>
            </div>
          </div>
        )}

        {expanded === "tiktok" && (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-white">TikTok Plugin</h2>
            <p className="text-xs text-slate-400">
              Paste your TikTok Sandbox <strong>Client Key</strong> and{" "}
              <strong>Client Secret</strong>, then click{" "}
              <strong>Save &amp; Connect TikTok</strong> to authorize{" "}
              <code>@asklibz</code> via OAuth (tokens auto-refresh for 1 year).
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  TikTok Handle
                </label>
                <input
                  value={draft.plugins.tiktok.handle || ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plugins: {
                        ...draft.plugins,
                        tiktok: {
                          ...draft.plugins.tiktok,
                          handle: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="@asklibz"
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Sandbox Client Key
                </label>
                <input
                  value={draft.plugins.tiktok.clientKey || ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plugins: {
                        ...draft.plugins,
                        tiktok: {
                          ...draft.plugins.tiktok,
                          clientKey: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="sbaw..."
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Sandbox Client Secret
                </label>
                <input
                  type="password"
                  value={draft.plugins.tiktok.clientSecret || ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plugins: {
                        ...draft.plugins,
                        tiktok: {
                          ...draft.plugins.tiktok,
                          clientSecret: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="Paste Client Secret..."
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleSyncTikTok}
                disabled={ttSyncing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${ttSyncing ? "animate-spin" : ""}`}
                />
                {ttSyncing ? "Syncing..." : "Test & Sync Live Profile"}
              </button>
              <button
                type="button"
                onClick={handleConnectTikTok}
                disabled={ttConnecting || saving}
                className="hud-cta rounded-xl px-5 py-2 text-xs font-semibold"
              >
                {ttConnecting ? "Opening TikTok..." : "Save & Connect TikTok"}
              </button>
            </div>

            {ttLive && (
              <div className="mt-3 rounded-xl border border-cyan-400/20 bg-[#040c14] p-4">
                {ttLive.error ? (
                  <div className="text-xs text-red-300">
                    TikTok API Error: {ttLive.error}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {ttLive.profile?.displayName || "@asklibz"}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {ttLive.profile?.followerCount !== undefined
                            ? `${ttLive.profile.followerCount.toLocaleString()} followers`
                            : "Connected"}{" "}
                          ·{" "}
                          {ttLive.profile?.likesCount !== undefined
                            ? `${ttLive.profile.likesCount.toLocaleString()} likes`
                            : ""}{" "}
                          ·{" "}
                          {ttLive.profile?.videoCount !== undefined
                            ? `${ttLive.profile.videoCount} videos`
                            : `${ttLive.videos.length} recent videos`}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Live API
                        Verified
                      </span>
                    </div>

                    {ttLive.videos.length > 0 && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {ttLive.videos.slice(0, 4).map((v) => (
                          <a
                            key={v.id}
                            href={v.shareUrl || "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-cyan-400/15 bg-[#061420] p-2.5 text-xs transition hover:border-cyan-400/45"
                          >
                            <div className="flex items-center justify-between text-[10px] text-cyan-300">
                              <span>
                                {v.viewCount !== undefined
                                  ? `${v.viewCount.toLocaleString()} views`
                                  : "VIDEO"}
                              </span>
                              <span>
                                {v.likeCount !== undefined
                                  ? `${v.likeCount.toLocaleString()} likes`
                                  : ""}{" "}
                                {v.commentCount !== undefined
                                  ? `· ${v.commentCount} comments`
                                  : ""}
                              </span>
                            </div>
                            <div className="mt-1 line-clamp-2 text-slate-200">
                              {v.title || v.description || "(No caption)"}
                            </div>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {expanded === "telegram" && (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-white">
              Telegram Phone Pings Plugin
            </h2>
            <p className="text-xs text-slate-400">
              Get proactive brand partnership alerts straight on your phone even
              when you&apos;re away from your Mac.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Telegram Bot Token (from @BotFather)
                </label>
                <input
                  type="password"
                  value={draft.proactive.telegramBotToken}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      proactive: {
                        ...draft.proactive,
                        telegramBotToken: e.target.value,
                      },
                    })
                  }
                  placeholder="123456:ABC-DEF..."
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Your Telegram Chat ID
                </label>
                <input
                  value={draft.proactive.telegramChatId}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      proactive: {
                        ...draft.proactive,
                        telegramChatId: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. 987654321"
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => saveDraft(draft)}
                disabled={saving}
                className="hud-cta rounded-xl px-5 py-2 text-xs font-semibold"
              >
                {saving ? "Saving..." : "Save Telegram Plugin"}
              </button>
            </div>
          </div>
        )}

        {expanded === "postiz" && (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-white">
              Postiz Publishing Bridge (All 3 Platforms via 1 Key)
            </h2>
            <p className="text-xs text-slate-400">
              Easiest way to auto-upload videos to YouTube, Instagram Reels, and
              TikTok without fighting 3 separate OAuth app reviews.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Postiz API URL
                </label>
                <input
                  value={draft.postizApiUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, postizApiUrl: e.target.value })
                  }
                  placeholder="https://api.postiz.com (or http://localhost:5000)"
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Postiz API Key
                </label>
                <input
                  type="password"
                  value={draft.postizApiKey}
                  onChange={(e) =>
                    setDraft({ ...draft, postizApiKey: e.target.value })
                  }
                  placeholder="Paste Postiz API key..."
                  className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => saveDraft(draft)}
                disabled={saving}
                className="hud-cta rounded-xl px-5 py-2 text-xs font-semibold"
              >
                {saving ? "Saving..." : "Save Postiz Plugin"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
