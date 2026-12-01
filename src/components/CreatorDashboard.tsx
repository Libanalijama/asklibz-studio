"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  Brain,
  Calendar,
  Check,
  CheckCircle2,
  Film,
  Flame,
  FolderOpen,
  LayoutDashboard,
  Link2,
  Mail,
  Pencil,
  Play,
  Plug,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  AgentAvatar,
  DirectorOrbitalAvatar,
  type StudioPersona,
} from "./AgentAvatar";
import VideoJobCard from "./VideoJobCard";
import PublishTab from "./PublishTab";
import ViralLabTab from "./ViralLabTab";
import ProactivePopup from "./ProactivePopup";
import PluginsTab from "./PluginsTab";
import HomeDashboard from "./HomeDashboard";
import type {
  AgentRole,
  BrainFile,
  ChatMessage,
  ContentCard,
  CostLog,
  OutreachLead,
  ProactiveAlert,
  ProviderId,
  SettingsConfig,
  VideoJob,
} from "@/lib/types";

type UtilityView =
  | "home"
  | "project"
  | "plugins"
  | "viral"
  | "outreach"
  | "brain"
  | "settings";
type DeliverableTab = "roughcut" | "script" | "research" | "publish";

interface DashboardState {
  cards: ContentCard[];
  leads: OutreachLead[];
  messages: ChatMessage[];
  costLogs: CostLog[];
  videoJobs?: VideoJob[];
  alerts?: ProactiveAlert[];
  activeChats?: Record<string, { cardId: string; role: AgentRole; startedAt: string }>;
  todaySpendUsd: number;
  monthSpendUsd: number;
  settings: SettingsConfig;
  brainFiles: BrainFile[];
  skillFiles?: BrainFile[];
}

const AGENT_META: Record<AgentRole, { name: string; persona: StudioPersona }> = {
  chief: { name: "Director", persona: "director" },
  researcher: { name: "Scout", persona: "scout" },
  scriptwriter: { name: "Script", persona: "script" },
  editor: { name: "Cutter", persona: "cutter" },
  outreach: { name: "Outreach", persona: "thumbnail" },
};

const PROVIDER_MODELS: Record<
  ProviderId,
  { value: string; label: string }[]
> = {
  "claude-cli": [
    { value: "default", label: "Auto (Claude Pro Default)" },
    { value: "sonnet", label: "Claude Sonnet" },
    { value: "opus", label: "Claude Opus" },
    { value: "haiku", label: "Claude Haiku (Fast)" },
  ],
  "codex-cli": [
    { value: "default", label: "Auto (ChatGPT Plus Default)" },
    { value: "gpt-5", label: "GPT-5" },
    { value: "o4-mini", label: "o4-mini (Fast)" },
  ],
  openrouter: [
    { value: "anthropic/claude-sonnet-4", label: "Claude Sonnet 4" },
    { value: "openai/gpt-4o", label: "GPT-4o" },
    { value: "openai/gpt-4o-mini", label: "GPT-4o Mini (Cheap)" },
    { value: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash (Cheap)" },
  ],
  gemini: [
    { value: "gemini-2.5-flash", label: "Gemini 2.5 Flash (Free Tier)" },
    { value: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
  ],
  anthropic: [
    { value: "claude-sonnet-4-20250514", label: "Claude Sonnet 4" },
    { value: "claude-3-5-haiku-latest", label: "Claude 3.5 Haiku (Cheap)" },
  ],
  openai: [
    { value: "gpt-4o", label: "GPT-4o" },
    { value: "gpt-4o-mini", label: "GPT-4o Mini (Cheap)" },
  ],
  ollama: [
    { value: "llama3.2", label: "Llama 3.2 (Local)" },
    { value: "qwen2.5", label: "Qwen 2.5 (Local)" },
    { value: "mistral", label: "Mistral (Local)" },
  ],
  demo: [{ value: "demo-mode", label: "Demo Preview ($0)" }],
};

function guessWorkingAgentFromPrompt(
  text: string,
  hasVideo: boolean
): StudioPersona {
  if (hasVideo) return "cutter";
  const lower = text.toLowerCase();
  if (/\b(@editor|@cutter|rough cut|hyperframes|premiere|ffmpeg|edit this video|edit my video)\b/.test(lower)) {
    return "cutter";
  }
  if (/\b(@outreach|sponsor|sponsorship|brand deal|outreach|pitch)\b/.test(lower)) {
    return "thumbnail";
  }
  if (/\b(@script|script|hook|hooks|caption|write a video)\b/.test(lower)) {
    return "script";
  }
  if (/\b(@research|@scout|research|trend|trends|competitor|outlier|outliers)\b/.test(lower)) {
    return "scout";
  }
  return "director";
}

function renderInlineMarkdown(text: string): React.ReactNode {
  const parts = text.split(
    /(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  );
  return parts.map((part, i) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-cyan-300 underline decoration-cyan-400/40 underline-offset-2 hover:text-cyan-200"
        >
          {linkMatch[1]}
        </a>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={i} className="italic text-cyan-100/80">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded bg-cyan-950/80 px-1.5 py-0.5 font-mono text-xs text-cyan-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function renderFormattedText(text: string): React.ReactNode {
  return text.split("\n").map((line, lineIdx) => {
    const trimmed = line.trim();
    if (trimmed === "") return <div key={lineIdx} className="h-2" />;
    if (trimmed.startsWith("### ")) {
      return (
        <h3 key={lineIdx} className="mt-2 text-sm font-semibold text-white">
          {renderInlineMarkdown(trimmed.slice(4))}
        </h3>
      );
    }
    if (trimmed.startsWith("## ")) {
      return (
        <h2 key={lineIdx} className="mt-2 text-sm font-bold text-cyan-100">
          {renderInlineMarkdown(trimmed.slice(3))}
        </h2>
      );
    }
    if (trimmed.startsWith("# ")) {
      return (
        <h1 key={lineIdx} className="mt-1 text-base font-bold text-white">
          {renderInlineMarkdown(trimmed.slice(2))}
        </h1>
      );
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      return (
        <div key={lineIdx} className="flex gap-2 pl-1">
          <span className="text-cyan-400">•</span>
          <span className="flex-1">{renderInlineMarkdown(trimmed.slice(2))}</span>
        </div>
      );
    }
    return <div key={lineIdx}>{renderInlineMarkdown(line)}</div>;
  });
}

function extractCleanScript(raw: string): string {
  const text = raw.trim();
  if (!text) return "";

  // 1. Explicit script fence if present
  const markerMatch = text.match(/<!--\s*SCRIPT_START\s*-->([\s\S]*?)<!--\s*SCRIPT_END\s*-->/i);
  if (markerMatch) return markerMatch[1].trim();

  // 2. Find a "## Script" / "### Script" / "**Script" section header
  const startRegex = /^(?:#{1,3}\s+(?:full\s+)?script\b.*|\*\*(?:full\s+)?script\b[^*\n]*\*\*.*)$/im;
  const startMatch = startRegex.exec(text);
  let slice = startMatch ? text.slice(startMatch.index) : text;

  // 3. Trim trailing non-script sections (filming notes, check questions, captions, etc.)
  const lines = slice.split("\n");
  const endSectionRegex =
    /^(?:#{1,3}\s+|\*\*)(?:record it|talking points|filming notes|production notes|shooting notes|before you|one check|quick check|notes\b|caption|captions|titles?\b|next steps|why this works|how to shoot|camera notes|b-roll checklist)/i;

  const kept: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    // Skip checking line 0 (the "## Script:" header itself)
    if (i > 2 && endSectionRegex.test(trimmed)) {
      break;
    }
    if (i > 4 && /^---+$/.test(trimmed)) {
      // Stop at a horizontal divider if what follows looks like meta/notes
      const nextNonEmpty = lines.slice(i + 1).find((l) => l.trim().length > 0)?.trim() || "";
      if (endSectionRegex.test(nextNonEmpty) || /^(?:want me to|let me know|tell me|once you)/i.test(nextNonEmpty)) {
        break;
      }
    }
    kept.push(lines[i]);
  }

  return kept.join("\n").trim();
}

function formatClock(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const isToday = d.toDateString() === new Date().toDateString();
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return isToday
    ? `Today ${time}`
    : `${d.toLocaleDateString([], { month: "short", day: "numeric" })} ${time}`;
}

function formatDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec)) return "—";
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function CreatorDashboard() {
  const [data, setData] = useState<DashboardState | null>(null);
  const [view, setView] = useState<UtilityView>("home");
  const [activeCardId, setActiveCardId] = useState<string>("");
  const [deliverableTab, setDeliverableTab] = useState<DeliverableTab>("roughcut");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  // Director prompt + attachments
  const [prompt, setPrompt] = useState("");
  const [sending, setSending] = useState(false);
  const [workingPersona, setWorkingPersona] = useState<StudioPersona | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatFootagePaths, setChatFootagePaths] = useState<string[]>([]);
  const [chatReferencePath, setChatReferencePath] = useState("");
  const [chatReferenceUrl, setChatReferenceUrl] = useState("");
  const [showRefUrlInput, setShowRefUrlInput] = useState(false);
  const [chatPicking, setChatPicking] = useState<null | "files" | "folder" | "ref">(null);
  const [inspectorRevision, setInspectorRevision] = useState("");
  const [revisingInspector, setRevisingInspector] = useState(false);
  const [scriptEditorDraft, setScriptEditorDraft] = useState("");
  const [scriptDirty, setScriptDirty] = useState(false);

  // Brain & Settings
  const [activeBrain, setActiveBrain] = useState("visual-style.md");
  const [activeBrainFolder, setActiveBrainFolder] = useState<"brain" | "skills">("brain");
  const [brainDraft, setBrainDraft] = useState("");
  const [savingBrain, setSavingBrain] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState<SettingsConfig | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [cliStatus, setCliStatus] = useState<{ claude: boolean; codex: boolean } | null>(null);
  const [checkingInbox, setCheckingInbox] = useState(false);
  const [simulatingAlert, setSimulatingAlert] = useState(false);
  const [hiddenAlertIds, setHiddenAlertIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const fetchState = async (options?: { syncDrafts?: boolean }) => {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (!res.ok) return;
    const json = (await res.json()) as DashboardState;
    setData(json);
    setSettingsDraft((prev) =>
      options?.syncDrafts || !prev ? json.settings : prev
    );
    // Functional updater prevents stale polling closures from ever jumping
    // back to cards[0] while watching a video or working in another project.
    setActiveCardId((prev) => {
      if (prev && json.cards.some((c) => c.id === prev)) return prev;
      return json.cards[0]?.id || "";
    });
    const sourceList =
      activeBrainFolder === "skills" ? json.skillFiles || [] : json.brainFiles;
    const currentFile =
      sourceList.find((f) => f.filename === activeBrain) || sourceList[0];
    if (currentFile && !savingBrain) {
      setBrainDraft((prev) =>
        options?.syncDrafts || !prev ? currentFile.content : prev
      );
      setActiveBrain((prev) => prev || currentFile.filename);
    }
  };

  useEffect(() => {
    fetchState();
    fetch("/api/cli-status")
      .then((r) => r.json())
      .then((s) => setCliStatus(s))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasRunningVideoJob = Boolean(
    data?.videoJobs?.some((j) => j.status === "running")
  );
  const hasActiveChat = Boolean(
    data?.activeChats && Object.keys(data.activeChats).length > 0
  );

  useEffect(() => {
    const ms = hasRunningVideoJob || hasActiveChat || sending ? 2000 : 15000;
    const interval = setInterval(() => {
      fetchState();
    }, ms);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasRunningVideoJob, hasActiveChat, sending]);

  const handleCheckProactiveNow = async () => {
    setCheckingInbox(true);
    try {
      const res = await fetch("/api/proactive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check-now" }),
      });
      const json = await res.json();
      await fetchState();
      if (json.error) {
        showToast(json.error);
      } else {
        showToast(
          `Checked ${json.checkedEmails || 0} unread email(s) · ${
            json.newAlerts?.length || 0
          } new alert(s)`
        );
      }
    } finally {
      setCheckingInbox(false);
    }
  };

  const handleSimulateBrandAlert = async () => {
    setSimulatingAlert(true);
    try {
      const res = await fetch("/api/proactive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "simulate" }),
      });
      if (res.ok) {
        setHiddenAlertIds([]);
        await fetchState();
        showToast("Simulated incoming brand deal — check the popup & Mac alert!");
      }
    } finally {
      setSimulatingAlert(false);
    }
  };

  const activeCard =
    data?.cards.find((c) => c.id === activeCardId) || data?.cards[0] || null;

  // Strictly scope messages to the active Project (matched by cardId or by linked videoJobId)
  const projectJobIds = new Set(
    (data?.videoJobs || [])
      .filter((j) => activeCard && j.cardId === activeCard.id)
      .map((j) => j.id)
  );
  const projectMessages = (data?.messages || []).filter((m) => {
    if (!activeCard) return false;
    if (m.cardId) return m.cardId === activeCard.id;
    if (m.videoJobId && projectJobIds.has(m.videoJobId)) return true;
    return false;
  });

  // Instant jump to the bottom whenever entering a project or switching chats
  useEffect(() => {
    if (view !== "project") return;
    const raf = requestAnimationFrame(() => {
      chatEndRef.current?.scrollIntoView({ behavior: "auto" });
    });
    return () => cancelAnimationFrame(raf);
  }, [view, activeCard?.id]);

  // Sync editable Confirmed Script draft when active project or confirmed script changes
  useEffect(() => {
    setScriptEditorDraft(activeCard?.script || "");
    setScriptDirty(false);
  }, [activeCard?.id, activeCard?.script]);

  // Smooth scroll when a new message arrives inside the open chat
  useEffect(() => {
    if (view !== "project") return;
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [projectMessages.length]);

  const handleCreateProject = async () => {
    const num = (data?.cards.length || 0) + 1;
    const res = await fetch("/api/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `Project ${num}`,
        stage: "idea",
      }),
    });
    if (res.ok) {
      const { card } = await res.json();
      await fetchState();
      setActiveCardId(card.id);
      setView("project");
      setDeliverableTab("roughcut");
      setRenamingId(card.id);
      setRenameDraft(card.title);
      showToast(`Created ${card.title}`);
    }
  };

  const handleCommitRename = async (cardId: string) => {
    const clean = renameDraft.trim();
    setRenamingId(null);
    if (!clean) return;
    await fetch("/api/cards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cardId, title: clean }),
    });
    await fetchState();
  };

  const handleDeleteProject = async (cardId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await fetch(`/api/cards?id=${encodeURIComponent(cardId)}`, {
      method: "DELETE",
    });
    if (activeCardId === cardId) setActiveCardId("");
    await fetchState();
    showToast("Project removed");
  };

  const handleChatPick = async (mode: "files" | "folder" | "ref") => {
    setChatPicking(mode);
    try {
      const res = await fetch("/api/video/pick-local", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: mode === "ref" ? "file" : mode,
          promptText:
            mode === "folder"
              ? "Link a Mac footage folder"
              : mode === "ref"
              ? "Pick a reference video to match style from"
              : "Attach video clip(s)",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Finder failed");
      if (json.canceled) return;
      if (mode === "ref" && json.filePath) {
        setChatReferencePath(json.filePath);
        showToast("Attached reference video");
      } else if (Array.isArray(json.paths) && json.paths.length > 0) {
        setChatFootagePaths((prev) => Array.from(new Set([...prev, ...json.paths])));
        showToast(`Attached ${json.paths.length} item(s)`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not open Finder");
    } finally {
      setChatPicking(null);
    }
  };

  const handleSendToDirector = async (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text || sending || !activeCard) return;

    const attachmentsPayload =
      !customPrompt &&
      (chatFootagePaths.length > 0 || chatReferencePath || chatReferenceUrl.trim())
        ? {
            footagePaths: chatFootagePaths.length ? chatFootagePaths : undefined,
            referencePath: chatReferencePath || undefined,
            referenceUrl: chatReferenceUrl.trim() || undefined,
          }
        : undefined;

    const guessed = guessWorkingAgentFromPrompt(text, Boolean(attachmentsPayload));
    setSending(true);
    setWorkingPersona(guessed);
    setChatError(null);
    if (!customPrompt) setPrompt("");

    if (attachmentsPayload) {
      setChatFootagePaths([]);
      setChatReferencePath("");
      setChatReferenceUrl("");
      setShowRefUrlInput(false);
    }

    // Auto-name brand-new generic "Project N" cards from the first prompt
    if (/^Project \d+$/i.test(activeCard.title) && text.length > 4) {
      const smartTitle = text.length > 44 ? `${text.slice(0, 41)}...` : text;
      fetch("/api/cards", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: activeCard.id, title: smartTitle }),
      }).catch(() => {});
    }

    // Show user message immediately inside this project
    setData((prev) =>
      prev
        ? {
            ...prev,
            messages: [
              ...prev.messages,
              {
                id: `optimistic-${Date.now()}`,
                cardId: activeCard.id,
                sender: "user",
                content: text,
                attachments: attachmentsPayload,
                createdAt: new Date().toISOString(),
              },
            ],
          }
        : prev
    );

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          role: "chief",
          cardId: activeCard.id,
          attachments: attachmentsPayload,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setChatError(json.error || "Director request failed");
      } else {
        if (json.videoJob) {
          setDeliverableTab("roughcut");
          showToast("Cutter started working on your video");
        }
        await fetchState();
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSending(false);
      setWorkingPersona(null);
    }
  };

  const handleConfirmDeliverable = async (
    field: "script" | "researchNotes",
    content: string
  ) => {
    if (!activeCard) return;
    const payload: Record<string, unknown> = {
      id: activeCard.id,
      [field]: content,
    };
    if (field === "script" && content.trim() && activeCard.stage === "idea") {
      payload.stage = "scripting";
    }
    const res = await fetch("/api/cards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await fetchState();
      if (content.trim()) {
        setDeliverableTab(field === "script" ? "script" : "research");
        showToast(
          field === "script"
            ? "Confirmed and locked into Script tab"
            : "Saved to Research tab"
        );
      } else {
        showToast(
          field === "script" ? "Cleared Script tab" : "Cleared Research tab"
        );
      }
    }
  };

  const handleRevealInFinder = async (targetPath: string) => {
    const res = await fetch("/api/video/pick-local", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reveal", path: targetPath }),
    });
    showToast(res.ok ? "Revealed in Mac Finder" : "Path not found");
  };

  const handleInspectorRevise = async (job: VideoJob) => {
    if (!inspectorRevision.trim() || revisingInspector) return;
    setRevisingInspector(true);
    try {
      const res = await fetch("/api/video-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "revise",
          jobId: job.id,
          prompt: inspectorRevision.trim(),
          postToChat: true,
        }),
      });
      if (res.ok) {
        setInspectorRevision("");
        await fetchState();
        showToast(`Cutter started v${(job.version || 1) + 1} revision`);
      } else {
        const j = await res.json();
        showToast(j.error || "Could not start revision");
      }
    } finally {
      setRevisingInspector(false);
    }
  };

  const handleUpdateLeadStatus = async (
    lead: OutreachLead,
    status: OutreachLead["status"]
  ) => {
    await fetch("/api/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: lead.id, status }),
    });
    await fetchState();
    showToast(`Marked ${lead.brand} as ${status}`);
  };

  const handleDeleteLead = async (id: string) => {
    await fetch(`/api/leads?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await fetchState();
  };

  const handleSaveBrain = async () => {
    setSavingBrain(true);
    const res = await fetch("/api/brain", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: activeBrain,
        content: brainDraft,
        folder: activeBrainFolder,
      }),
    });
    setSavingBrain(false);
    if (res.ok) {
      await fetchState();
      showToast(`Saved ${activeBrain}`);
    }
  };

  const handleSaveSettings = async () => {
    if (!settingsDraft) return;
    setSavingSettings(true);
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsDraft),
    });
    setSavingSettings(false);
    if (res.ok) {
      await fetchState({ syncDrafts: true });
      showToast("Settings saved");
    }
  };

  if (!data || !settingsDraft) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#040b11] text-cyan-300/80">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Loading AskLibz...
      </div>
    );
  }

  const jobs = data.videoJobs || [];
  const projectJob = activeCard
    ? jobs.find((j) => j.cardId === activeCard.id) || null
    : null;
  const cutterRunning = projectJob?.status === "running";
  const serverActiveChat = activeCard
    ? data.activeChats?.[activeCard.id]
    : undefined;
  const isThinking = sending || Boolean(serverActiveChat);
  const liveWorkingPersona: StudioPersona | null = sending
    ? workingPersona
    : serverActiveChat
    ? AGENT_META[serverActiveChat.role].persona
    : null;
  const anyAgentWorking = isThinking || cutterRunning;

  // Live status of each agent in the single team strip (NO duplicates!)
  const teamStatus: {
    persona: StudioPersona;
    name: string;
    working: boolean;
    done: boolean;
    activity: string;
    tab?: DeliverableTab;
  }[] = [
    {
      persona: "scout",
      name: "Scout",
      working: isThinking && liveWorkingPersona === "scout",
      done: Boolean(activeCard?.researchNotes?.trim()),
      activity:
        isThinking && liveWorkingPersona === "scout"
          ? "Searching live YouTube..."
          : activeCard?.researchNotes
          ? "Research ready"
          : "Idle",
      tab: "research",
    },
    {
      persona: "script",
      name: "Script",
      working: isThinking && liveWorkingPersona === "script",
      done: Boolean(activeCard?.script?.trim()),
      activity:
        isThinking && liveWorkingPersona === "script"
          ? "Writing in your voice..."
          : activeCard?.script
          ? "Script ready"
          : "Idle",
      tab: "script",
    },
    {
      persona: "cutter",
      name: "Cutter",
      working: cutterRunning || (isThinking && liveWorkingPersona === "cutter"),
      done: Boolean(
        !cutterRunning &&
          (projectJob?.outputVideoPath || activeCard?.renderedVideoPath)
      ),
      activity: cutterRunning
        ? `Rendering v${projectJob?.version || 1}...`
        : isThinking && liveWorkingPersona === "cutter"
        ? "Launching edit..."
        : projectJob?.outputVideoPath || activeCard?.renderedVideoPath
        ? "Cut ready"
        : "Idle",
      tab: "roughcut",
    },
    {
      persona: "publisher",
      name: "Publisher",
      working: false,
      done: Boolean(activeCard?.stage === "scheduled" || activeCard?.scheduledFor),
      activity:
        activeCard?.stage === "scheduled" ? "Scheduled" : "Standing by",
      tab: "publish",
    },
  ];

  // Clear plain-English live activity banner headline
  const liveHeadline = cutterRunning
    ? `Cutter is working on v${projectJob?.version || 1}`
    : isThinking
    ? `${
        liveWorkingPersona === "scout"
          ? "Scout is researching live trends..."
          : liveWorkingPersona === "script"
          ? "Script is writing in your voice..."
          : liveWorkingPersona === "cutter"
          ? "Cutter is starting your video edit..."
          : liveWorkingPersona === "thumbnail"
          ? "Outreach is working on your brand deal plan..."
          : "Director is thinking..."
      }`
    : projectJob?.outputVideoPath || activeCard?.renderedVideoPath
    ? "The rough cut is ready for review."
    : activeCard?.script
    ? "Script is ready — attach footage when you want Cutter to edit."
    : "Tell Director what you want to make in this project.";

  const liveSubtext = cutterRunning
    ? projectJob?.logs[projectJob.logs.length - 1]?.message ||
      "Building with Claude Opus + HyperFrames..."
    : isThinking
    ? "Using your Brand Brain & live tools..."
    : "Scout, Script, Cutter, and Publisher work automatically behind Director.";

  const activePreviewPath =
    projectJob?.outputVideoPath ||
    activeCard?.renderedVideoPath ||
    activeCard?.footagePath ||
    "";
  const activePreviewUrl = activePreviewPath
    ? `/api/media/stream?path=${encodeURIComponent(
        activePreviewPath
      )}&v=${encodeURIComponent(
        projectJob?.updatedAt || activeCard?.updatedAt || ""
      )}`
    : null;

  const draftLeadsCount = data.leads.filter((l) => l.status === "draft").length;
  const unreadAlerts = (data.alerts || []).filter((a) => a.status === "unread");
  const activePopupAlert =
    unreadAlerts.find((a) => !hiddenAlertIds.includes(a.id)) || null;
  const gmailConfigured = Boolean(
    data.settings.proactive?.gmailAddress &&
      data.settings.proactive?.gmailAppPassword
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#040b11] text-[#e6f4f9]">
      {/* ULTRA-CLEAN TOP HUD BAR */}
      <header className="hud-top-beam z-20 flex h-14 shrink-0 items-center justify-between bg-[#050f18]/90 px-5 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-3.5">
          <button
            onClick={() => setView("home")}
            className="flex shrink-0 items-center gap-2.5"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-yellow-300/40 bg-gradient-to-br from-[#0e347a] to-[#1d5bd6] text-[11px] font-black tracking-tight text-[#facc15] shadow-[0_0_12px_rgba(250,204,21,0.28)]">
              AL
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-white">
              AskLibz
            </span>
          </button>

          <span className="text-cyan-400/30">/</span>

          {view === "project" && activeCard ? (
            renamingId === activeCard.id ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCommitRename(activeCard.id);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  autoFocus
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onBlur={() => handleCommitRename(activeCard.id)}
                  className="w-60 rounded-md border border-cyan-400/50 bg-[#061420] px-2 py-1 text-xs font-medium text-white outline-none"
                />
              </form>
            ) : (
              <button
                onClick={() => {
                  setRenamingId(activeCard.id);
                  setRenameDraft(activeCard.title);
                }}
                title="Click to rename project"
                className="group flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-cyan-100 hover:bg-cyan-400/10"
              >
                <span className="max-w-[300px] truncate">{activeCard.title}</span>
                <Pencil className="h-3 w-3 shrink-0 text-slate-500 opacity-0 transition group-hover:opacity-100" />
              </button>
            )
          ) : (
            <span className="text-xs font-medium capitalize text-cyan-200">
              {view === "home"
                ? "Morning Dashboard"
                : view === "brain"
                ? "Brain & Skills"
                : view}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              if (unreadAlerts.length > 0) {
                setHiddenAlertIds([]);
              } else {
                setView("plugins");
              }
            }}
            title={
              unreadAlerts.length > 0
                ? `${unreadAlerts.length} proactive brand alert(s)`
                : "Proactive Alerts & Gmail Watcher"
            }
            className="relative rounded-lg border border-cyan-400/15 bg-[#06131d] p-1.5 text-slate-300 transition hover:border-cyan-400/45 hover:text-cyan-200"
          >
            <Bell className="h-4 w-4" />
            {unreadAlerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-cyan-400 text-[10px] font-bold text-[#03131c] shadow-[0_0_10px_#22d3ee]">
                {unreadAlerts.length}
              </span>
            )}
          </button>
          <div className="hidden items-center gap-2 rounded-lg border border-cyan-400/15 bg-[#06131d] px-2.5 py-1 font-mono text-[11px] sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span className="text-slate-300">${data.todaySpendUsd.toFixed(4)}</span>
          </div>
          <button
            onClick={handleCreateProject}
            className="hud-cta inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
          >
            <Plus className="h-3.5 w-3.5" /> New Project
          </button>
        </div>
      </header>

      {/* BODY: CLEAN PROJECTS SIDEBAR + UNIFIED STUDIO */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT SIDEBAR = PROJECTS ONLY (No duplicate agents!) */}
        <aside className="flex w-60 shrink-0 flex-col border-r border-cyan-400/15 bg-[#040d15]/95 px-3 py-4">
          <button
            type="button"
            onClick={() => setView("home")}
            className={`mb-3 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition ${
              view === "home"
                ? "hud-panel-active text-white"
                : "border border-transparent text-slate-300 hover:bg-cyan-400/10 hover:text-white"
            }`}
          >
            <LayoutDashboard className="h-4 w-4 text-yellow-300" />
            <span>Dashboard</span>
          </button>

          <div className="mb-2.5 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Projects
            </span>
            <button
              onClick={handleCreateProject}
              title="New Project"
              className="rounded-md p-1 text-cyan-300 hover:bg-cyan-400/15"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
            {data.cards.map((card) => {
              const cardJob = jobs.find((j) => j.cardId === card.id);
              const isRunning = cardJob?.status === "running";
              const isChatActive = Boolean(data.activeChats?.[card.id]);
              const isDone = Boolean(
                cardJob?.outputVideoPath || card.renderedVideoPath
              );
              const active = view === "project" && activeCard?.id === card.id;

              return (
                <div
                  key={card.id}
                  onClick={() => {
                    setActiveCardId(card.id);
                    setView("project");
                  }}
                  className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2.5 text-left transition ${
                    active
                      ? "hud-panel-active text-white"
                      : "border border-transparent text-slate-400 hover:bg-cyan-400/5 hover:text-slate-100"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        isRunning || isChatActive
                          ? "animate-ping bg-cyan-400"
                          : isDone
                          ? "bg-emerald-400"
                          : card.script
                          ? "bg-amber-300"
                          : "bg-slate-600"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium">
                        {card.title}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {isRunning
                          ? "Cutter rendering..."
                          : isChatActive
                          ? "Agent thinking..."
                          : isDone
                          ? "Rough cut ready"
                          : card.script
                          ? "Script confirmed"
                          : "New project"}
                      </div>
                    </div>
                  </div>
                  {data.cards.length > 1 && (
                    <button
                      onClick={(e) => handleDeleteProject(card.id, e)}
                      className="rounded p-1 text-slate-600 opacity-0 transition hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
                      title="Delete project"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Minimal Bottom Utilities */}
          <div className="mt-3 space-y-1 border-t border-cyan-400/10 pt-3 text-xs">
            {[
              { id: "plugins" as UtilityView, label: "Plugins", icon: Plug },
              { id: "viral" as UtilityView, label: "Viral Lab", icon: Flame },
              {
                id: "outreach" as UtilityView,
                label: `Outreach${draftLeadsCount ? ` (${draftLeadsCount})` : ""}`,
                icon: Mail,
              },
              { id: "brain" as UtilityView, label: "Brain & Skills", icon: Brain },
              { id: "settings" as UtilityView, label: "Models", icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const isAct = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 transition ${
                    isAct
                      ? "bg-cyan-400/15 text-cyan-200"
                      : "text-slate-400 hover:bg-cyan-400/5 hover:text-cyan-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-2 px-1">
            <div className="hud-hatch h-2 w-12 rounded-sm opacity-70" />
            <div className="h-px flex-1 bg-gradient-to-r from-cyan-400/35 to-transparent" />
          </div>
        </aside>

        {/* MAIN WORKSPACE */}
        <main className="flex-1 overflow-hidden">
          {view === "home" && (
            <HomeDashboard
              cards={data.cards}
              videoJobs={jobs}
              alerts={data.alerts || []}
              leads={data.leads || []}
              activeRoles={Object.values(data.activeChats || {}).map((c) => c.role)}
              checkingInbox={checkingInbox}
              onOpenProject={(cardId, tab) => {
                setActiveCardId(cardId);
                if (tab) setDeliverableTab(tab);
                setView("project");
              }}
              onCreateProject={handleCreateProject}
              onOpenPlugins={() => setView("plugins")}
              onOpenViralLab={() => setView("viral")}
              onOpenOutreach={() => setView("outreach")}
              onOpenAlerts={() => setHiddenAlertIds([])}
              onCheckGmail={handleCheckProactiveNow}
            />
          )}

          {/* ==========================================================
              PRIMARY VIEW: SIMPLE PROJECT STUDIO (DIRECTOR + DELIVERABLES)
             ========================================================== */}
          {view === "project" && activeCard && (
            <div className="grid h-full grid-cols-1 gap-4 p-4 xl:grid-cols-12">
              {/* CENTER: DIRECTOR HERO + SINGLE ANIMATED AGENT STRIP + PROJECT CHAT */}
              <div className="flex h-full min-h-0 flex-col gap-3.5 xl:col-span-8">
                {/* COMPACT HERO + LIVE ANIMATED AGENT TEAM */}
                <section className="hud-panel hud-grid relative shrink-0 rounded-2xl px-5 py-4">
                  <span className="pointer-events-none absolute left-2 top-2 h-2.5 w-2.5 border-l-2 border-t-2 border-cyan-300/80" />
                  <span className="pointer-events-none absolute right-2 top-2 h-2.5 w-2.5 border-r-2 border-t-2 border-cyan-300/80" />
                  <span className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b-2 border-l-2 border-cyan-300/80" />
                  <span className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b-2 border-r-2 border-cyan-300/80" />

                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <DirectorOrbitalAvatar
                      persona={
                        cutterRunning
                          ? "cutter"
                          : workingPersona || "director"
                      }
                      active={anyAgentWorking}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-white">Director</span>
                        <span className="rounded border border-cyan-400/35 bg-cyan-950/70 px-1.5 py-0.5 text-[10px] text-cyan-200">
                          Head agent
                        </span>
                        {anyAgentWorking && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-cyan-300">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300" />
                            Working live
                          </span>
                        )}
                      </div>
                      <h1 className="mt-1 truncate text-lg font-semibold text-white">
                        {liveHeadline}
                      </h1>
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {liveSubtext}
                      </p>
                    </div>
                  </div>

                  {/* SINGLE LIVE AGENT TEAM STRIP (Animated icons when working!) */}
                  <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-cyan-400/15 pt-3 sm:grid-cols-4">
                    {teamStatus.map((agent) => {
                      const isSelected = deliverableTab === agent.tab;
                      return (
                        <button
                          key={agent.name}
                          onClick={() => agent.tab && setDeliverableTab(agent.tab)}
                          className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                            agent.working
                              ? "hud-panel-active"
                              : isSelected
                              ? "border border-cyan-400/45 bg-cyan-400/10"
                              : "border border-cyan-400/10 bg-[#05101a]/70 hover:border-cyan-400/30"
                          }`}
                        >
                          <AgentAvatar
                            persona={agent.persona}
                            size={26}
                            working={agent.working}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                              <span>{agent.name}</span>
                              {agent.done && !agent.working && (
                                <Check className="h-3 w-3 text-emerald-400" />
                              )}
                            </div>
                            <div
                              className={`truncate text-[10px] ${
                                agent.working
                                  ? "font-medium text-cyan-300"
                                  : agent.done
                                  ? "text-emerald-300/80"
                                  : "text-slate-500"
                              }`}
                            >
                              {agent.activity}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* PROJECT CHAT THREAD (Strictly scoped to this project!) */}
                <section className="hud-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
                  <div className="flex-1 space-y-4 overflow-y-auto p-4">
                    {projectMessages.length === 0 ? (
                      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                        <AgentAvatar persona="director" size={44} />
                        <h2 className="mt-3 text-sm font-semibold text-white">
                          Fresh project: {activeCard.title}
                        </h2>
                        <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400">
                          Just tell Director what you want—research an idea,
                          write a script, or attach raw footage &amp; a
                          reference video for Cutter. Everything stays inside
                          this project.
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          {[
                            "Research 3 viral Reel ideas for my niche right now",
                            "Write a punchy 45-second script in my voice",
                          ].map((q) => (
                            <button
                              key={q}
                              onClick={() => handleSendToDirector(q)}
                              className="rounded-full border border-cyan-400/25 bg-[#061522] px-3 py-1.5 text-[11px] text-cyan-200 hover:border-cyan-400/60"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      projectMessages.map((m) => {
                        const isUser = m.sender === "user";
                        const meta = !isUser
                          ? AGENT_META[m.sender as AgentRole]
                          : null;
                        const msgJob = m.videoJobId
                          ? jobs.find((j) => j.id === m.videoJobId)
                          : null;

                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${
                              isUser ? "items-end" : "items-start"
                            }`}
                          >
                            {!isUser && meta && (
                              <div className="mb-1 flex items-center gap-2">
                                <AgentAvatar
                                  persona={meta.persona}
                                  size={18}
                                  working={msgJob?.status === "running"}
                                />
                                <span className="text-[11px] font-semibold text-cyan-200">
                                  {meta.name}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  {formatClock(m.createdAt)}
                                </span>
                              </div>
                            )}
                            <div
                              className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                                isUser
                                  ? "bg-gradient-to-r from-cyan-400 to-sky-400 font-medium text-[#03131c]"
                                  : "border border-cyan-400/15 bg-[#061420]/90 text-slate-200"
                              }`}
                            >
                              {isUser && m.attachments && (
                                <div className="mb-1.5 flex flex-wrap gap-1 text-[11px]">
                                  {(m.attachments.footagePaths || []).map((p) => (
                                    <span
                                      key={p}
                                      className="inline-flex items-center gap-1 rounded bg-black/20 px-1.5 py-0.5"
                                    >
                                      <Film className="h-3 w-3" />
                                      {p.replace(/\/+$/, "").split("/").pop()}
                                    </span>
                                  ))}
                                  {m.attachments.referenceUrl && (
                                    <span className="inline-flex items-center gap-1 rounded bg-black/20 px-1.5 py-0.5">
                                      <Link2 className="h-3 w-3" /> Ref URL
                                    </span>
                                  )}
                                </div>
                              )}
                              {isUser ? m.content : renderFormattedText(m.content)}
                              {msgJob && (
                                <VideoJobCard
                                  job={msgJob}
                                  compact
                                  onRefresh={fetchState}
                                  onToast={showToast}
                                  onOpenPublish={() =>
                                    setDeliverableTab("publish")
                                  }
                                />
                              )}
                              {!isUser && !msgJob && m.content.trim() && (() => {
                                const cleanedScript = extractCleanScript(m.content);
                                const isConfirmedScript =
                                  Boolean(activeCard.script) &&
                                  (activeCard.script === cleanedScript ||
                                    activeCard.script === m.content);
                                return (
                                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-cyan-400/10 pt-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleConfirmDeliverable("script", cleanedScript)
                                    }
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                                      isConfirmedScript
                                        ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                                        : "border-cyan-400/20 bg-[#040c14] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
                                    }`}
                                  >
                                    <Check className="h-2.5 w-2.5" />
                                    {isConfirmedScript
                                      ? "Confirmed Script"
                                      : "Confirm as Script"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleConfirmDeliverable(
                                        "researchNotes",
                                        m.content
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                                      activeCard.researchNotes === m.content
                                        ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
                                        : "border-cyan-400/20 bg-[#040c14] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
                                    }`}
                                  >
                                    <Check className="h-2.5 w-2.5" />
                                    {activeCard.researchNotes === m.content
                                      ? "Saved to Research"
                                      : "Save to Research"}
                                  </button>
                                </div>
                                );
                              })()}
                            </div>
                          </div>
                        );
                      })
                    )}

                    {isThinking && (
                      <div className="flex items-center gap-2.5 text-xs text-cyan-200">
                        <AgentAvatar
                          persona={liveWorkingPersona || "director"}
                          size={22}
                          working
                        />
                        <span>
                          {liveWorkingPersona === "scout"
                            ? "Scout is pulling fresh YouTube outliers..."
                            : liveWorkingPersona === "script"
                            ? "Script is drafting in your voice..."
                            : liveWorkingPersona === "cutter"
                            ? "Handing off to Cutter..."
                            : liveWorkingPersona === "thumbnail"
                            ? "Outreach is crafting your brand deal plan..."
                            : "Director is coordinating your team..."}
                        </span>
                      </div>
                    )}

                    {chatError && (
                      <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                        {chatError}
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* DIRECTOR PROMPT BAR */}
                  <div className="border-t border-cyan-400/15 bg-[#051019] p-3">
                    {(chatFootagePaths.length > 0 ||
                      chatReferencePath ||
                      chatReferenceUrl) && (
                      <div className="mb-2 flex flex-wrap gap-1.5 text-[11px]">
                        {chatFootagePaths.map((p) => (
                          <span
                            key={p}
                            className="inline-flex items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-400/10 px-2 py-0.5 text-cyan-200"
                          >
                            {p.endsWith("/") ? (
                              <FolderOpen className="h-3 w-3 text-amber-300" />
                            ) : (
                              <Film className="h-3 w-3" />
                            )}
                            {p.replace(/\/+$/, "").split("/").pop()}
                            <button
                              onClick={() =>
                                setChatFootagePaths((prev) =>
                                  prev.filter((x) => x !== p)
                                )
                              }
                            >
                              <X className="h-3 w-3 hover:text-red-300" />
                            </button>
                          </span>
                        ))}
                        {chatReferencePath && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-pink-400/35 bg-pink-400/10 px-2 py-0.5 text-pink-200">
                            <Sparkles className="h-3 w-3" /> Ref:{" "}
                            {chatReferencePath.split("/").pop()}
                            <button onClick={() => setChatReferencePath("")}>
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        )}
                        {chatReferenceUrl && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-pink-400/35 bg-pink-400/10 px-2 py-0.5 text-pink-200">
                            <Link2 className="h-3 w-3" /> Ref URL
                            <button onClick={() => setChatReferenceUrl("")}>
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        )}
                      </div>
                    )}

                    {showRefUrlInput && (
                      <div className="mb-2 flex items-center gap-2 rounded-lg border border-cyan-400/20 bg-[#040b11] px-2.5 py-1.5">
                        <Link2 className="h-3.5 w-3.5 text-cyan-400" />
                        <input
                          value={chatReferenceUrl}
                          onChange={(e) => setChatReferenceUrl(e.target.value)}
                          placeholder="Paste Instagram Reel / YouTube / TikTok reference link..."
                          className="flex-1 bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
                        />
                        <button
                          onClick={() => setShowRefUrlInput(false)}
                          className="text-xs text-slate-400 hover:text-white"
                        >
                          Done
                        </button>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendToDirector();
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Talk to Director — research, script, or attach a video + reference link to edit..."
                        className="flex-1 bg-transparent px-1.5 py-1 text-sm text-white outline-none placeholder:text-slate-500"
                      />
                      <button
                        type="submit"
                        disabled={sending || !prompt.trim()}
                        className="hud-cta inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-40"
                      >
                        <Send className="h-3.5 w-3.5" /> Send
                      </button>
                    </form>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-cyan-400/10 pt-2">
                      <button
                        type="button"
                        onClick={() => handleChatPick("files")}
                        disabled={chatPicking !== null}
                        className="inline-flex items-center gap-1 rounded-md border border-cyan-400/20 bg-[#061420] px-2 py-1 text-[11px] text-cyan-100 hover:border-cyan-400/50"
                      >
                        <Film className="h-3 w-3 text-cyan-400" /> + Video
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChatPick("folder")}
                        disabled={chatPicking !== null}
                        className="inline-flex items-center gap-1 rounded-md border border-cyan-400/20 bg-[#061420] px-2 py-1 text-[11px] text-cyan-100 hover:border-cyan-400/50"
                      >
                        <FolderOpen className="h-3 w-3 text-amber-300" /> + Folder
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChatPick("ref")}
                        disabled={chatPicking !== null}
                        className="inline-flex items-center gap-1 rounded-md border border-cyan-400/20 bg-[#061420] px-2 py-1 text-[11px] text-cyan-100 hover:border-cyan-400/50"
                      >
                        <Sparkles className="h-3 w-3 text-pink-300" /> + Reference
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRefUrlInput((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-md border border-cyan-400/20 bg-[#061420] px-2 py-1 text-[11px] text-cyan-100 hover:border-cyan-400/50"
                      >
                        <Link2 className="h-3 w-3 text-cyan-300" /> + Ref URL
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              {/* RIGHT: CLEAN PROJECT DELIVERABLES INSPECTOR */}
              <aside className="hud-panel flex h-full min-h-0 flex-col overflow-hidden rounded-2xl p-4 xl:col-span-4">
                {/* Simple 4-tab deliverable switcher */}
                <div className="mb-4 grid grid-cols-4 gap-1 rounded-xl border border-cyan-400/15 bg-[#040c14] p-1 text-[11px] font-medium">
                  {(
                    [
                      ["roughcut", "Video", Boolean(projectJob?.outputVideoPath || activeCard.renderedVideoPath)],
                      ["script", "Script", Boolean(activeCard.script)],
                      ["research", "Research", Boolean(activeCard.researchNotes)],
                      ["publish", "Publish", Boolean(activeCard.scheduledFor)],
                    ] as [DeliverableTab, string, boolean][]
                  ).map(([id, label, hasItem]) => (
                    <button
                      key={id}
                      onClick={() => setDeliverableTab(id)}
                      className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
                        deliverableTab === id
                          ? "bg-cyan-400/15 text-cyan-100 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.45)]"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <span>{label}</span>
                      {hasItem && (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      )}
                    </button>
                  ))}
                </div>

                {/* DELIVERABLE 1: VIDEO / ROUGH CUT */}
                {deliverableTab === "roughcut" && (
                  <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                    <div className="flex items-center gap-3">
                      <AgentAvatar
                        persona="cutter"
                        size={34}
                        working={cutterRunning}
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-white">
                          Rough cut
                        </h3>
                        <p className="truncate text-xs text-slate-400">
                          {activeCard.title}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3.5 overflow-hidden rounded-xl border border-cyan-400/20 bg-black">
                      {activePreviewUrl ? (
                        <video
                          key={activePreviewUrl}
                          src={`${activePreviewUrl}#t=0.5`}
                          preload="metadata"
                          controls
                          className="max-h-[290px] w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-44 flex-col items-center justify-center px-4 text-center text-xs text-slate-500">
                          <Film className="mb-2 h-6 w-6 text-cyan-400/40" />
                          Attach a video in Director chat and Cutter will drop
                          the finished edit here.
                        </div>
                      )}
                    </div>

                    {cutterRunning && projectJob && (
                      <div className="mt-3 space-y-1 rounded-xl border border-cyan-400/30 bg-[#040d15] p-3 font-mono text-[11px]">
                        <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-cyan-300">
                          <span className="flex items-center gap-1.5">
                            <RefreshCw className="h-3 w-3 animate-spin" /> Cutter
                            working (v{projectJob.version})
                          </span>
                        </div>
                        {projectJob.logs.slice(-4).map((l, i) => (
                          <div key={i} className="truncate text-slate-300">
                            › {l.message}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 space-y-2 border-t border-cyan-400/15 pt-3.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-slate-500">
                          Version
                        </span>
                        <span className="text-slate-200">
                          {projectJob ? `v${projectJob.version}` : "—"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-slate-500">
                          Duration
                        </span>
                        <span className="font-mono text-slate-200">
                          {formatDuration(
                            projectJob?.outputDurationSec ||
                              activeCard.videoMeta?.duration
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-slate-500">
                          Status
                        </span>
                        <span className="font-medium text-cyan-300">
                          {cutterRunning
                            ? "Rendering live..."
                            : projectJob?.outputVideoPath ||
                              activeCard.renderedVideoPath
                            ? "Ready for review"
                            : "Waiting for footage"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-slate-500">
                          Updated
                        </span>
                        <span className="text-slate-300">
                          {formatClock(
                            projectJob?.updatedAt || activeCard.updatedAt
                          )}
                        </span>
                      </div>
                    </div>

                    {projectJob && !cutterRunning && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleInspectorRevise(projectJob);
                        }}
                        className="mt-3.5 flex items-center gap-1.5 rounded-xl border border-cyan-400/20 bg-[#040c14] p-1.5"
                      >
                        <input
                          value={inspectorRevision}
                          onChange={(e) => setInspectorRevision(e.target.value)}
                          placeholder="Tweak cut or paste IG/YT ref URL..."
                          className="flex-1 bg-transparent px-2 py-1 text-xs text-white outline-none placeholder:text-slate-500"
                        />
                        <button
                          type="submit"
                          disabled={!inspectorRevision.trim() || revisingInspector}
                          className="rounded-lg bg-cyan-400/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-400/25 disabled:opacity-40"
                        >
                          Revise
                        </button>
                      </form>
                    )}

                    {activePreviewPath && (
                      <div className="mt-auto space-y-2 pt-4">
                        <a
                          href={`/api/media/stream?path=${encodeURIComponent(
                            activePreviewPath
                          )}&download=1`}
                          className="hud-cta flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"
                        >
                          <Play className="h-4 w-4 fill-current" /> Download
                          rough cut
                        </a>
                        <button
                          onClick={() => handleRevealInFinder(activePreviewPath)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-400/20 bg-[#061420] py-2 text-xs font-medium text-cyan-200 hover:border-cyan-400/45"
                        >
                          <FolderOpen className="h-3.5 w-3.5" /> Reveal in
                          Finder (for Premiere)
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* DELIVERABLE 2: SCRIPT */}
                {deliverableTab === "script" && (
                  <div className="flex min-h-0 flex-1 flex-col">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <AgentAvatar
                          persona="script"
                          size={30}
                          working={sending && workingPersona === "script"}
                        />
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            Confirmed Script
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            Only scripts you explicitly confirm appear here
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {scriptDirty && (
                          <button
                            type="button"
                            onClick={() =>
                              handleConfirmDeliverable("script", scriptEditorDraft)
                            }
                            className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                          >
                            Save
                          </button>
                        )}
                        {activeCard.script && (
                          <button
                            type="button"
                            onClick={() => handleConfirmDeliverable("script", "")}
                            className="rounded-md border border-slate-700 bg-[#040c14] px-2 py-1 text-[10px] text-slate-400 hover:border-red-400/40 hover:text-red-300"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                    <textarea
                      value={scriptEditorDraft}
                      onChange={(e) => {
                        setScriptEditorDraft(e.target.value);
                        setScriptDirty(e.target.value !== (activeCard.script || ""));
                      }}
                      placeholder={
                        'No confirmed script yet.\n\nDraft and refine ideas with Director in chat, then click "Confirm as Script" under the version you want to lock in (only the clean script section is extracted, and you can also edit it directly here).'
                      }
                      className="flex-1 resize-none overflow-y-auto whitespace-pre-wrap rounded-xl border border-cyan-400/15 bg-[#040c14] p-3.5 font-mono text-xs leading-relaxed text-slate-200 outline-none placeholder:text-slate-500 focus:border-cyan-400/45"
                    />
                  </div>
                )}

                {/* DELIVERABLE 3: RESEARCH */}
                {deliverableTab === "research" && (
                  <div className="flex min-h-0 flex-1 flex-col">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <AgentAvatar
                          persona="scout"
                          size={30}
                          working={sending && workingPersona === "scout"}
                        />
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            Saved Research
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            Only research you explicitly save appears here
                          </p>
                        </div>
                      </div>
                      {activeCard.researchNotes && (
                        <button
                          type="button"
                          onClick={() =>
                            handleConfirmDeliverable("researchNotes", "")
                          }
                          className="rounded-md border border-slate-700 bg-[#040c14] px-2 py-1 text-[10px] text-slate-400 hover:border-red-400/40 hover:text-red-300"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="flex-1 overflow-y-auto rounded-xl border border-cyan-400/15 bg-[#040c14] p-3.5 text-xs leading-relaxed text-slate-300">
                      {activeCard.researchNotes
                        ? renderFormattedText(activeCard.researchNotes)
                        : 'No saved research yet.\n\nAsk Director/Scout to research angles, then click "Save to Research" on findings you want to keep.'}
                    </div>
                  </div>
                )}

                {/* DELIVERABLE 4: PUBLISH */}
                {deliverableTab === "publish" && (
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    <PublishTab
                      cards={[activeCard]}
                      initialCardId={activeCard.id}
                      onRefresh={fetchState}
                      onToast={showToast}
                    />
                  </div>
                )}
              </aside>
            </div>
          )}

          {/* UTILITY VIEWS (Plugins / Viral Lab / Outreach / Brain & Skills / Settings) */}
          {view === "plugins" && (
            <div className="h-full overflow-y-auto p-5">
              <PluginsTab
                settings={data.settings}
                onSave={async (next) => {
                  const res = await fetch("/api/settings", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(next),
                  });
                  if (res.ok) {
                    await fetchState();
                    showToast("Plugin saved");
                  }
                }}
                onCheckGmail={handleCheckProactiveNow}
                onSimulateAlert={handleSimulateBrandAlert}
                checkingInbox={checkingInbox}
                simulatingAlert={simulatingAlert}
              />
            </div>
          )}

          {view === "viral" && (
            <div className="h-full overflow-y-auto p-5">
              <ViralLabTab
                cards={data.cards}
                initialCardId={activeCard?.id}
                onRefresh={fetchState}
                onToast={showToast}
                onOpenStudio={() => {
                  setView("project");
                  setDeliverableTab("roughcut");
                }}
                onOpenPublish={(cardId) => {
                  setActiveCardId(cardId);
                  setView("project");
                  setDeliverableTab("publish");
                }}
              />
            </div>
          )}

          {view === "outreach" && (
            <div className="h-full overflow-y-auto p-5">
              <div className="mx-auto max-w-4xl space-y-4">
                <div className="hud-panel flex items-center gap-2 rounded-xl px-4 py-3 text-xs text-cyan-200">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-400" />
                  <span>
                    <strong>Approval Gate Active:</strong> Nothing is emailed
                    until you approve.
                  </span>
                </div>
                {data.leads.map((lead) => (
                  <div key={lead.id} className="hud-panel rounded-2xl p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <AgentAvatar persona="thumbnail" size={24} />
                          <h3 className="text-base font-semibold text-white">
                            {lead.brand}
                          </h3>
                          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                            {lead.estimatedDeal}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          {lead.contactName} · {lead.contactEmail}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteLead(lead.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 rounded-xl border border-cyan-400/15 bg-[#040c14] p-3.5 text-xs">
                      <div className="font-semibold text-cyan-200">
                        Subject: {lead.emailSubject}
                      </div>
                      <pre className="mt-2 whitespace-pre-wrap font-sans leading-relaxed text-slate-300">
                        {lead.emailBody}
                      </pre>
                    </div>
                    <div className="mt-3 flex gap-2">
                      {lead.status === "draft" && (
                        <button
                          onClick={() => handleUpdateLeadStatus(lead, "approved")}
                          className="hud-cta inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      <a
                        href={`mailto:${encodeURIComponent(
                          lead.contactEmail
                        )}?subject=${encodeURIComponent(
                          lead.emailSubject
                        )}&body=${encodeURIComponent(lead.emailBody)}`}
                        onClick={() => handleUpdateLeadStatus(lead, "sent")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-[#071826] px-3 py-1.5 text-xs font-medium text-cyan-100"
                      >
                        <Mail className="h-3.5 w-3.5" /> Open in Mail
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === "brain" && (
            <div className="h-full overflow-y-auto p-5">
              <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-4">
                <div className="space-y-4">
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                      Brand Brain
                    </div>
                    <div className="space-y-1.5">
                      {data.brainFiles.map((file) => (
                        <button
                          key={file.filename}
                          onClick={() => {
                            setActiveBrainFolder("brain");
                            setActiveBrain(file.filename);
                            setBrainDraft(file.content);
                          }}
                          className={`w-full rounded-xl border px-3 py-2 text-left font-mono text-xs ${
                            activeBrainFolder === "brain" &&
                            activeBrain === file.filename
                              ? "hud-panel-active text-cyan-100"
                              : "border-cyan-400/15 bg-[#06131d] text-slate-400 hover:text-white"
                          }`}
                        >
                          {file.filename}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                      Pluggable Skills
                    </div>
                    <div className="space-y-1.5">
                      {(data.skillFiles || []).map((file) => (
                        <button
                          key={file.filename}
                          onClick={() => {
                            setActiveBrainFolder("skills");
                            setActiveBrain(file.filename);
                            setBrainDraft(file.content);
                          }}
                          className={`w-full rounded-xl border px-3 py-2 text-left font-mono text-xs ${
                            activeBrainFolder === "skills" &&
                            activeBrain === file.filename
                              ? "hud-panel-active text-amber-100"
                              : "border-cyan-400/15 bg-[#06131d] text-slate-400 hover:text-white"
                          }`}
                        >
                          {file.filename}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="hud-panel flex flex-col rounded-2xl p-4 md:col-span-3">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-xs text-cyan-300">
                      data/{activeBrainFolder}/{activeBrain}
                    </span>
                    <button
                      onClick={handleSaveBrain}
                      disabled={savingBrain}
                      className="hud-cta rounded-lg px-4 py-1.5 text-xs font-semibold"
                    >
                      {savingBrain ? "Saving..." : "Save File"}
                    </button>
                  </div>
                  <textarea
                    value={brainDraft}
                    onChange={(e) => setBrainDraft(e.target.value)}
                    rows={18}
                    className="w-full flex-1 rounded-xl border border-cyan-400/15 bg-[#040c14] p-3.5 font-mono text-xs leading-relaxed text-slate-200 outline-none focus:border-cyan-400/50"
                  />
                </div>
              </div>
            </div>
          )}

          {view === "settings" && (
            <div className="h-full overflow-y-auto p-5">
              <div className="mx-auto max-w-4xl space-y-5">
                <div className="hud-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl p-4 text-xs text-cyan-100">
                  <strong>Connected Subscriptions ($0 Extra API Cost)</strong>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-emerald-300">
                      Claude Pro: {cliStatus?.claude ? "Connected" : "Checking"}
                    </span>
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-emerald-300">
                      ChatGPT Plus: {cliStatus?.codex ? "Connected" : "Checking"}
                    </span>
                  </div>
                </div>

                {/* Mause-Style Proactive Gmail Watcher & Push Alerts */}
                <div className="hud-panel rounded-2xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Bell className="h-4 w-4 text-cyan-400" /> Proactive
                        Brand Partnership Watcher (Mause-Style)
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">
                        Automatically watches Gmail for sponsorship/brand emails
                        &amp; overdue follow-ups, drafts 3 reply options using
                        your rate card, and pings you on Mac &amp; Telegram
                        without being prompted.
                      </p>
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-cyan-400/25 bg-[#061420] px-3 py-1.5 text-xs font-medium text-cyan-100">
                      <input
                        type="checkbox"
                        checked={settingsDraft.proactive.enabled}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            proactive: {
                              ...settingsDraft.proactive,
                              enabled: e.target.checked,
                            },
                          })
                        }
                        className="accent-cyan-400"
                      />
                      Auto-Watch On
                    </label>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">
                        Gmail Address
                      </label>
                      <input
                        value={settingsDraft.proactive.gmailAddress}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            proactive: {
                              ...settingsDraft.proactive,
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
                          get one here
                        </a>
                        )
                      </label>
                      <input
                        type="password"
                        value={settingsDraft.proactive.gmailAppPassword}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            proactive: {
                              ...settingsDraft.proactive,
                              gmailAppPassword: e.target.value,
                            },
                          })
                        }
                        placeholder="xxxx xxxx xxxx xxxx"
                        className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">
                        Optional Telegram Bot Token (Phone Pings)
                      </label>
                      <input
                        type="password"
                        value={settingsDraft.proactive.telegramBotToken}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            proactive: {
                              ...settingsDraft.proactive,
                              telegramBotToken: e.target.value,
                            },
                          })
                        }
                        placeholder="From @BotFather (optional)"
                        className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">
                        Optional Telegram Chat ID
                      </label>
                      <input
                        value={settingsDraft.proactive.telegramChatId}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            proactive: {
                              ...settingsDraft.proactive,
                              telegramChatId: e.target.value,
                            },
                          })
                        }
                        placeholder="e.g. 123456789 (optional)"
                        className="w-full rounded-lg border border-cyan-400/20 bg-[#040c14] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-cyan-400/15 pt-3.5">
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                      <label className="flex items-center gap-2">
                        <span>Check every</span>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={settingsDraft.proactive.pollIntervalMin}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              proactive: {
                                ...settingsDraft.proactive,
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
                          checked={settingsDraft.proactive.macNotifications}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              proactive: {
                                ...settingsDraft.proactive,
                                macNotifications: e.target.checked,
                              },
                            })
                          }
                          className="accent-cyan-400"
                        />
                        Mac Desktop Notifications
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSimulateBrandAlert}
                        disabled={simulatingAlert}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-pink-400/35 bg-pink-500/10 px-3 py-1.5 text-xs font-medium text-pink-200 hover:bg-pink-500/20 disabled:opacity-50"
                      >
                        {simulatingAlert ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        Test Brand Deal Alert
                      </button>
                      <button
                        type="button"
                        onClick={handleCheckProactiveNow}
                        disabled={checkingInbox}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${
                            checkingInbox ? "animate-spin" : ""
                          }`}
                        />
                        Check Gmail Now
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveSettings}
                        disabled={savingSettings}
                        className="hud-cta rounded-lg px-4 py-1.5 text-xs font-semibold"
                      >
                        {savingSettings ? "Saving..." : "Save"}
                      </button>
                    </div>
                  </div>

                  {data.settings.proactive?.lastCheckedAt && (
                    <div className="mt-2 text-[11px] text-slate-500">
                      Last checked:{" "}
                      {formatClock(data.settings.proactive.lastCheckedAt)}
                      {data.settings.proactive.lastError && (
                        <span className="ml-2 text-red-400">
                          · Error: {data.settings.proactive.lastError}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="hud-panel rounded-2xl p-5">
                  <h2 className="text-sm font-semibold text-white">
                    Agent Model Routing
                  </h2>
                  <div className="mt-4 space-y-2.5">
                    {(Object.keys(AGENT_META) as AgentRole[]).map((role) => (
                      <div
                        key={role}
                        className="grid grid-cols-1 items-center gap-2 rounded-xl border border-cyan-400/15 bg-[#040c14] p-3 sm:grid-cols-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <AgentAvatar
                            persona={AGENT_META[role].persona}
                            size={24}
                          />
                          <span className="text-xs font-semibold text-white">
                            {AGENT_META[role].name}
                          </span>
                        </div>
                        <select
                          value={settingsDraft.roleModels[role].provider}
                          onChange={(e) => {
                            const nextProvider = e.target.value as ProviderId;
                            const firstModel =
                              PROVIDER_MODELS[nextProvider]?.[0]?.value ?? "default";
                            setSettingsDraft({
                              ...settingsDraft,
                              roleModels: {
                                ...settingsDraft.roleModels,
                                [role]: {
                                  provider: nextProvider,
                                  model: firstModel,
                                },
                              },
                            });
                          }}
                          className="rounded-lg border border-cyan-400/20 bg-[#071521] px-2.5 py-1.5 text-xs text-cyan-100"
                        >
                          <option value="claude-cli">Claude Pro CLI ($0)</option>
                          <option value="codex-cli">ChatGPT Plus CLI ($0)</option>
                          <option value="gemini">Google Gemini</option>
                          <option value="openrouter">OpenRouter</option>
                          <option value="anthropic">Anthropic API</option>
                          <option value="openai">OpenAI API</option>
                          <option value="ollama">Ollama (Local)</option>
                          <option value="demo">Demo Mode</option>
                        </select>
                        <select
                          value={
                            PROVIDER_MODELS[
                              settingsDraft.roleModels[role].provider
                            ]?.some(
                              (m) =>
                                m.value === settingsDraft.roleModels[role].model
                            )
                              ? settingsDraft.roleModels[role].model
                              : PROVIDER_MODELS[
                                  settingsDraft.roleModels[role].provider
                                ]?.[0]?.value ?? "default"
                          }
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              roleModels: {
                                ...settingsDraft.roleModels,
                                [role]: {
                                  ...settingsDraft.roleModels[role],
                                  model: e.target.value,
                                },
                              },
                            })
                          }
                          className="rounded-lg border border-cyan-400/20 bg-[#071521] px-2.5 py-1.5 text-xs text-cyan-100"
                        >
                          {(
                            PROVIDER_MODELS[
                              settingsDraft.roleModels[role].provider
                            ] ?? [{ value: "default", label: "Auto" }]
                          ).map((m) => (
                            <option key={m.value} value={m.value}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={handleSaveSettings}
                      disabled={savingSettings}
                      className="hud-cta rounded-xl px-5 py-2 text-xs font-semibold"
                    >
                      {savingSettings ? "Saving..." : "Save Settings"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MAUSE-STYLE PROACTIVE BRAND DEAL POPUP */}
      {activePopupAlert && (
        <ProactivePopup
          alert={activePopupAlert}
          gmailConfigured={gmailConfigured}
          onRefresh={fetchState}
          onToast={showToast}
          onClose={() =>
            setHiddenAlertIds((prev) => [...prev, activePopupAlert.id])
          }
        />
      )}

      {/* TOAST */}
      {toast && (
        <div className="hud-panel-active fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2.5 text-xs font-medium text-cyan-100">
          {toast}
        </div>
      )}
    </div>
  );
}
