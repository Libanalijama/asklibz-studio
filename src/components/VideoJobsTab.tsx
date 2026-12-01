"use client";

import React, { useState } from "react";
import {
  Film,
  FolderOpen,
  Link2,
  RefreshCw,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import type { VideoJob } from "@/lib/types";
import VideoJobCard from "./VideoJobCard";

interface VideoJobsTabProps {
  jobs: VideoJob[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
  onOpenPublish: (cardId: string) => void;
}

function baseName(p: string): string {
  const clean = p.replace(/\/+$/, "");
  return clean.split("/").pop() || p;
}

export default function VideoJobsTab({
  jobs,
  onRefresh,
  onToast,
  onOpenPublish,
}: VideoJobsTabProps) {
  const [prompt, setPrompt] = useState("");
  const [footagePaths, setFootagePaths] = useState<string[]>([]);
  const [referencePath, setReferencePath] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [picking, setPicking] = useState<null | "files" | "folder" | "ref">(null);
  const [launching, setLaunching] = useState(false);

  const pickFromFinder = async (mode: "files" | "folder" | "ref") => {
    setPicking(mode);
    try {
      const res = await fetch("/api/video/pick-local", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: mode === "ref" ? "file" : mode,
          promptText:
            mode === "folder"
              ? "Link a footage folder from your Mac"
              : mode === "ref"
              ? "Pick a reference video to replicate style/animations from"
              : "Pick raw video clip(s) or assets from your Mac",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Finder failed");
      if (json.canceled) return;
      if (mode === "ref" && json.filePath) {
        setReferencePath(json.filePath);
        onToast(`Attached reference: ${baseName(json.filePath)}`);
      } else if (Array.isArray(json.paths) && json.paths.length > 0) {
        setFootagePaths((prev) => Array.from(new Set([...prev, ...json.paths])));
        onToast(`Linked ${json.paths.length} item(s) from Finder`);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not open Finder");
    } finally {
      setPicking(null);
    }
  };

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || launching) return;
    setLaunching(true);
    try {
      const res = await fetch("/api/video-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          prompt: prompt.trim(),
          footagePaths,
          referencePath: referencePath || undefined,
          referenceUrl: referenceUrl.trim() || undefined,
          postToChat: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to launch job");
      setPrompt("");
      setFootagePaths([]);
      setReferencePath("");
      setReferenceUrl("");
      await onRefresh();
      onToast("Handed off to your Autonomous Video Editor Agent!");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Launch failed");
    } finally {
      setLaunching(false);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    await fetch(`/api/video-jobs?id=${encodeURIComponent(jobId)}`, {
      method: "DELETE",
    });
    await onRefresh();
    onToast("Video job removed");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Autonomous Brief Launcher */}
      <form
        onSubmit={handleLaunch}
        className="hud-panel space-y-4 rounded-2xl p-5"
      >
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Wand2 className="h-4 w-4 text-cyan-400" /> Hand Off a Video to
            Cutter (Claude Opus + HyperFrames)
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            No sliders or timeline clicking. Link your footage or Mac folder, add
            an optional reference video, describe what you want, and Cutter
            builds and renders the finished MP4 for you.
          </p>
        </div>

        {/* Mac Finder Pickers */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => pickFromFinder("files")}
            disabled={picking !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50"
          >
            <Film className="h-3.5 w-3.5" />
            {picking === "files" ? "Opening Finder..." : "+ Pick Video / Clips"}
          </button>
          <button
            type="button"
            onClick={() => pickFromFinder("folder")}
            disabled={picking !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-400/20 disabled:opacity-50"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            {picking === "folder" ? "Opening Finder..." : "+ Link Mac Folder"}
          </button>
          <button
            type="button"
            onClick={() => pickFromFinder("ref")}
            disabled={picking !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-pink-400/35 bg-pink-400/10 px-3 py-1.5 text-xs font-medium text-pink-200 hover:bg-pink-400/20 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {picking === "ref" ? "Opening Finder..." : "+ Pick Reference Video"}
          </button>
        </div>

        {/* Attached Chips */}
        {(footagePaths.length > 0 || referencePath) && (
          <div className="flex flex-wrap gap-1.5 text-xs">
            {footagePaths.map((p) => (
              <span
                key={p}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-zinc-200"
              >
                {p.endsWith("/") ? (
                  <FolderOpen className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Film className="h-3.5 w-3.5 text-indigo-400" />
                )}
                {baseName(p)}
                <button
                  type="button"
                  onClick={() =>
                    setFootagePaths((prev) => prev.filter((x) => x !== p))
                  }
                  className="text-zinc-500 hover:text-red-400"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            {referencePath && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/40 bg-orange-500/15 px-2.5 py-1 text-orange-200">
                <Sparkles className="h-3.5 w-3.5" /> Ref:{" "}
                {baseName(referencePath)}
                <button
                  type="button"
                  onClick={() => setReferencePath("")}
                  className="text-orange-300 hover:text-red-300"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
          </div>
        )}

        {/* Optional Reference URL */}
        <div className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-[#040c14] px-3 py-2">
          <Link2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
          <input
            value={referenceUrl}
            onChange={(e) => setReferenceUrl(e.target.value)}
            placeholder="Optional: Paste a YouTube / Short / Reel / TikTok reference URL to match its animations & style..."
            className="w-full bg-transparent text-xs text-cyan-50 outline-none placeholder:text-slate-500"
          />
        </div>

        {/* Creative Brief */}
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Tell Cutter what you want... e.g. 'Match the clean Apple/editorial style of this reference video using my clips'"
          className="w-full rounded-xl border border-cyan-400/20 bg-[#040c14] p-3 text-xs leading-relaxed text-white outline-none focus:border-cyan-400/60"
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!prompt.trim() || launching}
            className="hud-cta inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-40"
          >
            {launching ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" /> Handing off...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Let Editor Agent Build Video
              </>
            )}
          </button>
        </div>
      </form>

      {/* Jobs Gallery */}
      <div className="space-y-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Video Deliveries ({jobs.length})
        </div>
        {jobs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 py-12 text-center text-xs text-zinc-500">
            No autonomous video jobs yet. Attach footage above or directly in{" "}
            <strong>Head of Agents</strong> chat and tell it what to whip up!
          </div>
        ) : (
          jobs.map((job) => (
            <VideoJobCard
              key={job.id}
              job={job}
              onRefresh={onRefresh}
              onToast={onToast}
              onOpenPublish={onOpenPublish}
              onDelete={handleDeleteJob}
            />
          ))
        )}
      </div>
    </div>
  );
}
