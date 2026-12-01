"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ExternalLink,
  Film,
  Instagram,
  Music2,
  Play,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Youtube,
} from "lucide-react";
import JarvisCommandCore, { type JarvisAgentNode } from "./JarvisCommandCore";
import type {
  ContentCard,
  OutreachLead,
  ProactiveAlert,
  VideoJob,
} from "@/lib/types";

interface AnalyticsPayload {
  fetchedAt: string;
  totals: {
    followers: number;
    videosMade: number;
    runningJobs: number;
    activeProjects: number;
    confirmedScripts: number;
    scheduledCount: number;
    unreadAlerts: number;
    draftLeads: number;
    todaySpendUsd: number;
  };
  instagram: {
    connected: boolean;
    handle?: string;
    avgRecentLikes: number;
    error?: string;
    profile?: {
      username: string;
      followersCount?: number;
      followsCount?: number;
      mediaCount?: number;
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
  };
  tiktok: {
    connected: boolean;
    handle?: string;
    recentViews: number;
    error?: string;
    profile?: {
      displayName: string;
      followerCount?: number;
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
      createTime?: number;
    }[];
  };
  youtube: {
    connected: boolean;
    handle: string;
    channelUrl: string;
  };
  gmail: {
    connected: boolean;
    watching: boolean;
    lastCheckedAt?: string;
  };
}

interface HomeDashboardProps {
  cards: ContentCard[];
  videoJobs: VideoJob[];
  alerts: ProactiveAlert[];
  leads: OutreachLead[];
  activeRoles?: string[];
  checkingInbox: boolean;
  onOpenProject: (cardId: string, tab?: "roughcut" | "script" | "research" | "publish") => void;
  onCreateProject: () => void;
  onOpenPlugins: () => void;
  onOpenViralLab: () => void;
  onOpenOutreach: () => void;
  onOpenAlerts: () => void;
  onCheckGmail: () => Promise<void>;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning, Liban";
  if (hour < 18) return "Good afternoon, Liban";
  return "Good evening, Liban";
}

function formatDateHeader(): string {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

function formatShortDate(isoOrUnix?: string | number): string {
  if (!isoOrUnix) return "";
  const d =
    typeof isoOrUnix === "number" ? new Date(isoOrUnix * 1000) : new Date(isoOrUnix);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function HomeDashboard({
  cards,
  videoJobs,
  alerts,
  leads,
  activeRoles = [],
  checkingInbox,
  onOpenProject,
  onCreateProject,
  onOpenPlugins,
  onOpenViralLab,
  onOpenOutreach,
  onOpenAlerts,
  onCheckGmail,
}: HomeDashboardProps) {
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [postFilter, setPostFilter] = useState<"all" | "instagram" | "tiktok">("all");

  const loadAnalytics = async (force = false) => {
    if (force) setRefreshing(true);
    try {
      const res = await fetch(`/api/analytics${force ? "?refresh=1" : ""}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as AnalyticsPayload;
        setAnalytics(json);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAnalytics(false);
  }, []);

  const unreadAlerts = alerts.filter((a) => a.status === "unread");
  const draftLeads = leads.filter((l) => l.status === "draft");
  const runningJobs = videoJobs.filter((j) => j.status === "running");

  // Build smart, honest "What should be done today" checklist from REAL state
  const actionItems: {
    id: string;
    priority: "urgent" | "ready" | "next";
    tag: string;
    title: string;
    subtitle: string;
    cta: string;
    onClick: () => void;
  }[] = [];

  if (unreadAlerts.length > 0) {
    actionItems.push({
      id: "alerts",
      priority: "urgent",
      tag: "Brand Deal",
      title: `${unreadAlerts.length} unread brand deal alert${unreadAlerts.length > 1 ? "s" : ""}`,
      subtitle: unreadAlerts[0].title || "Drafted replies are waiting for your 1-click approval.",
      cta: "Review Deal",
      onClick: onOpenAlerts,
    });
  }

  for (const job of runningJobs) {
    const card = cards.find((c) => c.id === job.cardId);
    actionItems.push({
      id: `running-${job.id}`,
      priority: "ready",
      tag: "Rendering Live",
      title: `Cutter is editing v${job.version || 1}: ${card?.title || job.title}`,
      subtitle: job.logs[job.logs.length - 1]?.message || "Working in the background...",
      cta: "Watch Progress",
      onClick: () => job.cardId && onOpenProject(job.cardId, "roughcut"),
    });
  }

  // Projects with finished rough cuts not yet scheduled
  const readyToPostCards = cards.filter((c) => {
    if (c.stage === "scheduled" || c.scheduledFor) return false;
    const job = videoJobs.find((j) => j.cardId === c.id);
    return Boolean(c.renderedVideoPath || (job?.status === "completed" && job.outputVideoPath));
  });

  for (const card of readyToPostCards.slice(0, 2)) {
    actionItems.push({
      id: `ready-${card.id}`,
      priority: "ready",
      tag: "Ready to Post",
      title: `Review & publish: ${card.title}`,
      subtitle: "Rough cut is rendered — open in Premiere or prep captions & publish.",
      cta: "Open Video",
      onClick: () => onOpenProject(card.id, "roughcut"),
    });
  }

  // Projects with confirmed scripts waiting on footage
  const needFootageCards = cards.filter((c) => {
    const hasCut =
      Boolean(c.renderedVideoPath) ||
      videoJobs.some((j) => j.cardId === c.id && j.outputVideoPath);
    return Boolean(c.script?.trim()) && !hasCut;
  });

  for (const card of needFootageCards.slice(0, 2)) {
    actionItems.push({
      id: `film-${card.id}`,
      priority: "next",
      tag: "Film & Cut",
      title: `Film & drop footage for: ${card.title}`,
      subtitle: "Script is confirmed — attach raw clips to hand off to Cutter.",
      cta: "Open Project",
      onClick: () => onOpenProject(card.id, "script"),
    });
  }

  if (draftLeads.length > 0) {
    actionItems.push({
      id: "outreach",
      priority: "next",
      tag: "Sponsors",
      title: `${draftLeads.length} sponsor pitch draft${draftLeads.length > 1 ? "s" : ""} ready`,
      subtitle: `Includes ${draftLeads.slice(0, 2).map((l) => l.brand).join(", ")}.`,
      cta: "Open Outreach",
      onClick: onOpenOutreach,
    });
  }

  if (actionItems.length === 0) {
    actionItems.push({
      id: "fresh-start",
      priority: "next",
      tag: "Start Creating",
      title: "Kick off today's next Reel / TikTok",
      subtitle: "Pitch an angle with Director or drop raw footage straight into Cutter.",
      cta: "New Project",
      onClick: onCreateProject,
    });
  }

  // Combine recent posts from Instagram + TikTok
  const recentPosts: {
    id: string;
    platform: "instagram" | "tiktok";
    title: string;
    metric1: string;
    metric2: string;
    date: string;
    sortTs: number;
    url?: string;
  }[] = [];

  if (analytics?.instagram.media) {
    for (const m of analytics.instagram.media) {
      recentPosts.push({
        id: `ig-${m.id}`,
        platform: "instagram",
        title: (m.caption || "(No caption)").replace(/\s+/g, " "),
        metric1: `${(m.likeCount ?? 0).toLocaleString()} likes`,
        metric2: `${(m.commentsCount ?? 0).toLocaleString()} comments`,
        date: formatShortDate(m.timestamp),
        sortTs: m.timestamp ? new Date(m.timestamp).getTime() : 0,
        url: m.permalink,
      });
    }
  }

  if (analytics?.tiktok.videos) {
    for (const v of analytics.tiktok.videos) {
      recentPosts.push({
        id: `tt-${v.id}`,
        platform: "tiktok",
        title: (v.title || v.description || "(No caption)").replace(/\s+/g, " "),
        metric1: `${(v.viewCount ?? 0).toLocaleString()} views`,
        metric2: `${(v.likeCount ?? 0).toLocaleString()} likes`,
        date: formatShortDate(v.createTime),
        sortTs: v.createTime ? v.createTime * 1000 : 0,
        url: v.shareUrl,
      });
    }
  }

  recentPosts.sort((a, b) => b.sortTs - a.sortTs);
  const filteredPosts =
    postFilter === "all"
      ? recentPosts
      : recentPosts.filter((p) => p.platform === postFilter);

  const igFollowers = analytics?.instagram.profile?.followersCount;
  const ttFollowers = analytics?.tiktok.profile?.followerCount;
  const totalAudience = (igFollowers ?? 0) + (ttFollowers ?? 0);

  const confirmedScriptsCount = cards.filter((c) => Boolean(c.script?.trim())).length;
  const videosMadeCount =
    analytics?.totals.videosMade ??
    videoJobs.filter((j) => j.status === "completed").length;
  const connectedChannelsCount =
    (analytics?.instagram.connected ? 1 : 0) +
    (analytics?.tiktok.connected ? 1 : 0) +
    (analytics?.youtube.connected ? 1 : 0);

  const firstReadyCard = readyToPostCards[0] || cards[0];
  const firstScriptCard = needFootageCards[0] || cards.find((c) => c.script?.trim()) || cards[0];

  const directorBusy = activeRoles.includes("chief");
  const scoutBusy = activeRoles.includes("researcher") || refreshing;
  const scriptBusy = activeRoles.includes("scriptwriter");
  const cutterBusy = activeRoles.includes("editor") || runningJobs.length > 0;
  const outreachBusy = activeRoles.includes("outreach") || checkingInbox;

  const jarvisAgents: JarvisAgentNode[] = [
    {
      id: "director",
      name: "Director",
      role: "Head Agent",
      modelLabel: "ChatGPT Plus · Orchestrator",
      statusText:
        directorBusy
          ? "Thinking in chat..."
          : runningJobs.length > 0
          ? "Coordinating live render"
          : unreadAlerts.length > 0
          ? `${unreadAlerts.length} brand deal alert(s)`
          : "All 5 specialists standing by",
      detailText:
        directorBusy
          ? "Director is actively replying to your latest message right now..."
          : totalAudience > 0
          ? `Tracking ${totalAudience.toLocaleString()} followers across @asklibz · ${actionItems.length} action(s) on your radar today.`
          : "All 5 specialist agents synced and ready for your next video.",
      accentHex: "#b794f4",
      active: directorBusy || runningJobs.length > 0 || checkingInbox,
      ctaLabel: "Open Studio",
      onAction: () => (cards[0] ? onOpenProject(cards[0].id) : onCreateProject()),
    },
    {
      id: "scout",
      name: "Scout",
      role: "Research & Intel",
      modelLabel: "ChatGPT Plus · YT + Socials",
      statusText: scoutBusy
        ? "Researching live..."
        : igFollowers !== undefined
        ? `IG ${(igFollowers / 1000).toFixed(1)}K · TT ${ttFollowers ?? 0}`
        : "Ready to scout viral angles",
      detailText: `Synced ${analytics?.instagram.media.length ?? 0} recent Instagram posts and ${analytics?.tiktok.videos.length ?? 0} TikToks. Open Viral Lab to break down outliers.`,
      accentHex: "#6cc8ff",
      badge: scoutBusy
        ? "THINKING"
        : analytics?.instagram.connected || analytics?.tiktok.connected
        ? "LIVE"
        : undefined,
      active: scoutBusy,
      ctaLabel: "Open Viral Lab",
      onAction: onOpenViralLab,
    },
    {
      id: "script",
      name: "Script",
      role: "Hooks & Voice",
      modelLabel: "Claude Sonnet · Voice",
      statusText: scriptBusy
        ? "Drafting in your voice..."
        : `${confirmedScriptsCount} confirmed script${confirmedScriptsCount === 1 ? "" : "s"}`,
      detailText:
        confirmedScriptsCount > 0
          ? `${confirmedScriptsCount} project script(s) locked in your voice. Jump straight in to review or film.`
          : "No confirmed scripts locked yet — pitch an idea with Director to draft one.",
      accentHex: "#f7cf3d",
      badge: scriptBusy
        ? "WRITING"
        : confirmedScriptsCount > 0
        ? `${confirmedScriptsCount} READY`
        : undefined,
      active: scriptBusy,
      ctaLabel: "View Script",
      onAction: () =>
        firstScriptCard ? onOpenProject(firstScriptCard.id, "script") : onCreateProject(),
    },
    {
      id: "cutter",
      name: "Cutter",
      role: "Autonomous Editor",
      modelLabel: "Claude Opus · HyperFrames",
      statusText:
        runningJobs.length > 0
          ? `Rendering v${runningJobs[0].version || 1}...`
          : cutterBusy
          ? "Reviewing edit..."
          : `${videosMadeCount} rough cut${videosMadeCount === 1 ? "" : "s"} made`,
      detailText:
        runningJobs.length > 0
          ? runningJobs[0].logs[runningJobs[0].logs.length - 1]?.message ||
            "Rendering video edit autonomously right now..."
          : `${videosMadeCount} finished edit(s) ready to review in-app or reveal in Premiere Pro.`,
      accentHex: "#f96f5d",
      badge: runningJobs.length > 0 ? "RENDERING" : cutterBusy ? "WORKING" : videosMadeCount > 0 ? `${videosMadeCount} CUTS` : undefined,
      active: cutterBusy,
      ctaLabel: "Review Cuts",
      onAction: () =>
        firstReadyCard ? onOpenProject(firstReadyCard.id, "roughcut") : onCreateProject(),
    },
    {
      id: "thumbnail",
      name: "Outreach",
      role: "Brand Deals Watcher",
      modelLabel: "Claude Sonnet · Gmail",
      statusText: outreachBusy
        ? "Drafting your plan..."
        : unreadAlerts.length > 0
        ? `${unreadAlerts.length} brand deal${unreadAlerts.length === 1 ? "" : "s"} waiting!`
        : analytics?.gmail.watching
        ? "Watching Gmail live"
        : `${draftLeads.length} outreach drafts`,
      detailText: outreachBusy
        ? "Outreach is actively replying in your project chat right now..."
        : unreadAlerts.length > 0
        ? `Incoming ping: "${unreadAlerts[0].title}" — 3 tailored reply options ready for 1-click send.`
        : analytics?.gmail.watching
        ? "Actively watching liban@bangonentertainment.com for brand partnerships and sponsorships."
        : "Connect Gmail in Plugins to turn on proactive brand deal pings.",
      accentHex: "#f69ec4",
      badge: outreachBusy
        ? "THINKING"
        : unreadAlerts.length > 0
        ? `${unreadAlerts.length} NEW`
        : analytics?.gmail.watching
        ? "WATCHING"
        : undefined,
      active: outreachBusy,
      alerting: unreadAlerts.length > 0,
      ctaLabel: unreadAlerts.length > 0 ? "Review Deal" : "Open Outreach",
      onAction: unreadAlerts.length > 0 ? onOpenAlerts : onOpenOutreach,
    },
    {
      id: "publisher",
      name: "Publisher",
      role: "Multi-Platform Ship",
      modelLabel: `${connectedChannelsCount}/3 Channels Linked`,
      statusText:
        connectedChannelsCount > 0
          ? `${[
              analytics?.instagram.connected ? "IG" : null,
              analytics?.tiktok.connected ? "TT" : null,
              analytics?.youtube.connected ? "YT" : null,
            ]
              .filter(Boolean)
              .join(" · ")} connected`
          : "Link channels in Plugins",
      detailText:
        readyToPostCards.length > 0
          ? `${readyToPostCards.length} rough cut(s) ready to package with captions and publish.`
          : "Instagram, TikTok & YouTube accounts linked and standing by.",
      accentHex: "#63e675",
      badge: connectedChannelsCount > 0 ? `${connectedChannelsCount}/3 LIVE` : undefined,
      active: false,
      ctaLabel: "Manage Plugins",
      onAction: onOpenPlugins,
    },
  ];

  return (
    <div className="h-full overflow-y-auto p-5 lg:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* J.A.R.V.I.S. HOLOGRAPHIC AGENT COMMAND CORE */}
        <JarvisCommandCore
          greeting={getGreeting()}
          dateLabel={formatDateHeader()}
          totalAudience={totalAudience}
          activeHeadline={`Tracking ${totalAudience.toLocaleString()} followers · ${actionItems.length} item(s) on your radar today.`}
          agents={jarvisAgents}
          directorActive={runningJobs.length > 0 || checkingInbox || refreshing}
          checkingInbox={checkingInbox}
          refreshing={refreshing}
          onCheckGmail={onCheckGmail}
          onRefreshStats={() => loadAnalytics(true)}
          onCreateProject={onCreateProject}
          onOpenDirector={() =>
            cards[0] ? onOpenProject(cards[0].id) : onCreateProject()
          }
        />

        {/* TOP 4 LIVE METRIC CARDS */}
        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {/* 1. Instagram */}
          <div className="hud-panel flex flex-col justify-between rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-pink-400/30 bg-pink-500/10">
                  <Instagram className="h-4 w-4 text-pink-400" />
                </span>
                <div>
                  <div className="text-xs font-semibold text-white">Instagram</div>
                  <div className="text-[10px] text-slate-400">
                    @{analytics?.instagram.profile?.username || "asklibz"}
                  </div>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  analytics?.instagram.connected
                    ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                    : "border border-slate-700 bg-slate-800/70 text-slate-400"
                }`}
              >
                {loading ? "..." : analytics?.instagram.connected ? "Live" : "Offline"}
              </span>
            </div>
            <div className="mt-4">
              <div className="text-2xl font-bold tracking-tight text-white">
                {loading
                  ? "—"
                  : igFollowers !== undefined
                  ? igFollowers.toLocaleString()
                  : "—"}
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {analytics?.instagram.profile?.mediaCount !== undefined
                    ? `${analytics.instagram.profile.mediaCount} posts`
                    : "Followers"}
                </span>
                {analytics?.instagram.avgRecentLikes ? (
                  <span className="text-pink-300">
                    ~{analytics.instagram.avgRecentLikes} avg likes
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* 2. TikTok */}
          <div className="hud-panel flex flex-col justify-between rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10">
                  <Music2 className="h-4 w-4 text-cyan-300" />
                </span>
                <div>
                  <div className="text-xs font-semibold text-white">TikTok</div>
                  <div className="text-[10px] text-slate-400">
                    @{analytics?.tiktok.profile?.displayName || "asklibz"}
                  </div>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  analytics?.tiktok.connected
                    ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                    : "border border-slate-700 bg-slate-800/70 text-slate-400"
                }`}
              >
                {loading ? "..." : analytics?.tiktok.connected ? "Live" : "Offline"}
              </span>
            </div>
            <div className="mt-4">
              <div className="text-2xl font-bold tracking-tight text-white">
                {loading
                  ? "—"
                  : ttFollowers !== undefined
                  ? ttFollowers.toLocaleString()
                  : "—"}
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {analytics?.tiktok.profile?.likesCount !== undefined
                    ? `${analytics.tiktok.profile.likesCount.toLocaleString()} total likes`
                    : "Followers"}
                </span>
                {analytics?.tiktok.profile?.videoCount !== undefined ? (
                  <span className="text-cyan-300">
                    {analytics.tiktok.profile.videoCount} videos
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* 3. Studio Output / Videos Made */}
          <div className="hud-panel flex flex-col justify-between rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-yellow-400/30 bg-yellow-400/10">
                  <Film className="h-4 w-4 text-yellow-300" />
                </span>
                <div>
                  <div className="text-xs font-semibold text-white">
                    Videos Made
                  </div>
                  <div className="text-[10px] text-slate-400">
                    AskLibz Studio output
                  </div>
                </div>
              </div>
              {runningJobs.length > 0 && (
                <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-medium text-cyan-200">
                  {runningJobs.length} rendering
                </span>
              )}
            </div>
            <div className="mt-4">
              <div className="text-2xl font-bold tracking-tight text-white">
                {analytics?.totals.videosMade ??
                  videoJobs.filter((j) => j.status === "completed").length}
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>{cards.length} active projects</span>
                <span className="text-yellow-300">
                  {cards.filter((c) => Boolean(c.script?.trim())).length} confirmed scripts
                </span>
              </div>
            </div>
          </div>

          {/* 4. Brand Deals & Channels */}
          <div className="hud-panel flex flex-col justify-between rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/10">
                  <Bell className="h-4 w-4 text-emerald-300" />
                </span>
                <div>
                  <div className="text-xs font-semibold text-white">
                    Brand Deals
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {analytics?.gmail.watching
                      ? "Gmail watcher active"
                      : "Gmail plugin"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenPlugins}
                className="text-[10px] font-medium text-cyan-300 hover:underline"
              >
                Plugins
              </button>
            </div>
            <div className="mt-4">
              <div className="text-2xl font-bold tracking-tight text-white">
                {unreadAlerts.length}{" "}
                <span className="text-sm font-normal text-slate-400">
                  new
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>{draftLeads.length} outreach drafts</span>
                {analytics?.youtube.connected ? (
                  <span className="inline-flex items-center gap-1 text-red-300">
                    <Youtube className="h-3 w-3" />
                    {analytics.youtube.handle || "Linked"}
                  </span>
                ) : (
                  <span className="text-emerald-300">$0.00 AI cost</span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* MAIN 2-COLUMN BODY: TODAY'S ACTION PLAN + RECENT LIVE POSTS */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* LEFT: WHAT SHOULD BE DONE TODAY */}
          <div className="space-y-4 xl:col-span-7">
            <div className="hud-panel rounded-2xl p-5">
              <div className="mb-3.5 flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Sparkles className="h-4 w-4 text-yellow-300" />
                    What Should Be Done Today
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Prioritized automatically from your inbox, active cuts, and scripts.
                  </p>
                </div>
                <span className="rounded-full border border-cyan-400/20 bg-[#040c14] px-2.5 py-0.5 text-[10px] font-medium text-cyan-200">
                  {actionItems.length} action{actionItems.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="space-y-2.5">
                {actionItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/15 bg-[#05101a]/85 p-3.5 transition hover:border-cyan-400/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            item.priority === "urgent"
                              ? "border border-pink-400/35 bg-pink-500/15 text-pink-200"
                              : item.priority === "ready"
                              ? "border border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                              : "border border-yellow-400/30 bg-yellow-400/10 text-yellow-200"
                          }`}
                        >
                          {item.tag}
                        </span>
                        <span className="truncate text-xs font-semibold text-white">
                          {item.title}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[11px] text-slate-400">
                        {item.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={item.onClick}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-400/20"
                    >
                      {item.cta}
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* ACTIVE PROJECTS PIPELINE SNAPSHOT */}
            <div className="hud-panel rounded-2xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">
                  Jump Back Into a Project
                </h2>
                <button
                  type="button"
                  onClick={onCreateProject}
                  className="text-xs font-medium text-cyan-300 hover:underline"
                >
                  + New Project
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {cards.slice(0, 6).map((card) => {
                  const job = videoJobs.find((j) => j.cardId === card.id);
                  const hasCut = Boolean(
                    card.renderedVideoPath ||
                      (job?.status === "completed" && job.outputVideoPath)
                  );
                  const isRunning = job?.status === "running";
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => onOpenProject(card.id)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-cyan-400/15 bg-[#05101a]/80 px-3.5 py-2.5 text-left transition hover:border-cyan-400/45"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-white">
                          {card.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                          {isRunning ? (
                            <span className="text-cyan-300">Cutter rendering...</span>
                          ) : hasCut ? (
                            <span className="inline-flex items-center gap-1 text-emerald-300">
                              <Play className="h-2.5 w-2.5 fill-current" /> Rough cut ready
                            </span>
                          ) : card.script ? (
                            <span className="inline-flex items-center gap-1 text-yellow-300">
                              <CheckCircle2 className="h-2.5 w-2.5" /> Confirmed script
                            </span>
                          ) : (
                            <span>Drafting</span>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: LIVE RECENT POSTS (INSTAGRAM + TIKTOK) */}
          <div className="hud-panel flex flex-col rounded-2xl p-5 xl:col-span-5">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <TrendingUp className="h-4 w-4 text-cyan-300" />
                  Recent Live Posts
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Pulled straight from your connected accounts
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-cyan-400/15 bg-[#040c14] p-0.5 text-[10px]">
                {(["all", "instagram", "tiktok"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setPostFilter(tab)}
                    className={`rounded-md px-2 py-1 capitalize transition ${
                      postFilter === tab
                        ? "bg-cyan-400/20 font-semibold text-cyan-200"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="flex flex-1 items-center justify-center py-12 text-xs text-slate-400">
                <RefreshCw className="mr-2 h-3.5 w-3.5 animate-spin text-cyan-300" />
                Syncing Instagram &amp; TikTok...
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/15 p-6 text-center text-xs text-slate-400">
                <p>No live posts synced for this filter yet.</p>
                <button
                  type="button"
                  onClick={onOpenPlugins}
                  className="mt-2 text-cyan-300 underline"
                >
                  Check Plugins
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 overflow-y-auto pr-0.5">
                {filteredPosts.slice(0, 7).map((post) => (
                  <a
                    key={post.id}
                    href={post.url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block rounded-xl border border-cyan-400/15 bg-[#05101a]/80 p-3 transition hover:border-cyan-400/45"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                          post.platform === "instagram"
                            ? "border border-pink-400/30 bg-pink-500/10 text-pink-300"
                            : "border border-cyan-400/30 bg-cyan-500/10 text-cyan-200"
                        }`}
                      >
                        {post.platform === "instagram" ? (
                          <Instagram className="h-2.5 w-2.5" />
                        ) : (
                          <Music2 className="h-2.5 w-2.5" />
                        )}
                        {post.platform === "instagram" ? "Instagram" : "TikTok"}
                      </span>
                      <span className="flex items-center gap-1.5 text-slate-400">
                        <span>{post.date}</span>
                        <ExternalLink className="h-2.5 w-2.5 opacity-0 transition group-hover:opacity-100" />
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-200">
                      {post.title}
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-[11px] font-medium text-cyan-200/90">
                      <span>{post.metric1}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-300">{post.metric2}</span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
