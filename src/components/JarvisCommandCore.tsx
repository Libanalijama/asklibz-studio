"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Mail,
  Plus,
  RefreshCw,
} from "lucide-react";
import { AgentAvatar, type StudioPersona } from "./AgentAvatar";

export interface JarvisAgentNode {
  id: StudioPersona;
  name: string;
  role: string;
  modelLabel: string;
  statusText: string;
  detailText: string;
  accentHex: string;
  badge?: string;
  active: boolean;
  alerting?: boolean;
  ctaLabel: string;
  onAction: () => void;
}

interface JarvisCommandCoreProps {
  greeting: string;
  dateLabel: string;
  totalAudience: number;
  activeHeadline: string;
  agents: JarvisAgentNode[];
  directorActive: boolean;
  checkingInbox: boolean;
  refreshing: boolean;
  onCheckGmail: () => void;
  onRefreshStats: () => void;
  onCreateProject: () => void;
  onOpenDirector: () => void;
}

// Symmetric constellation layout inside a 1000x370 holographic coordinate stage
const NODE_POSITIONS: Record<
  Exclude<StudioPersona, "director">,
  { xPct: number; yPct: number; svgX: number; svgY: number; floatDelay: string }
> = {
  scout: { xPct: 16, yPct: 26, svgX: 160, svgY: 96, floatDelay: "0s" },
  cutter: { xPct: 84, yPct: 26, svgX: 840, svgY: 96, floatDelay: "0.7s" },
  script: { xPct: 16, yPct: 75, svgX: 160, svgY: 278, floatDelay: "1.3s" },
  thumbnail: { xPct: 84, yPct: 75, svgX: 840, svgY: 278, floatDelay: "0.4s" },
  publisher: { xPct: 50, yPct: 84, svgX: 500, svgY: 312, floatDelay: "1.0s" },
};

export default function JarvisCommandCore({
  greeting,
  dateLabel,
  totalAudience,
  activeHeadline,
  agents,
  directorActive,
  checkingInbox,
  refreshing,
  onCheckGmail,
  onRefreshStats,
  onCreateProject,
  onOpenDirector,
}: JarvisCommandCoreProps) {
  const [selectedId, setSelectedId] = useState<StudioPersona>("director");

  const specialists = agents.filter(
    (a): a is JarvisAgentNode & { id: Exclude<StudioPersona, "director"> } =>
      a.id !== "director"
  );
  const selectedAgent =
    agents.find((a) => a.id === selectedId) || agents[0] || null;

  return (
    <section className="hud-panel relative overflow-hidden rounded-2xl border border-cyan-400/30 bg-[#030b14]">
      {/* Deep Stark-HUD radial atmosphere + micro grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 44%, rgba(34,211,238,0.16) 0%, rgba(14,52,122,0.14) 36%, rgba(3,11,20,0.96) 76%), linear-gradient(rgba(56,189,248,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.045) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 28px 28px, 28px 28px",
        }}
      />

      {/* Precision HUD Corner Brackets */}
      <span className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 border-l-2 border-t-2 border-yellow-300/80" />
      <span className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 border-r-2 border-t-2 border-cyan-300/80" />
      <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b-2 border-l-2 border-cyan-300/80" />
      <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b-2 border-r-2 border-yellow-300/80" />

      {/* TOP TELEMETRY BAR */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-cyan-400/15 bg-[#040e19]/75 px-5 py-3.5 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-yellow-300/45 bg-gradient-to-br from-[#0e347a] to-[#1d5bd6] text-sm font-black tracking-tight text-[#facc15] shadow-[0_0_18px_rgba(250,204,21,0.28)]">
            AL
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-cyan-300/85">
              <span>ASKLIBZ // COMMAND CORE</span>
              <span className="text-slate-600">·</span>
              <span>{dateLabel}</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                ONLINE
              </span>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              {greeting}
              {totalAudience > 0 && (
                <span className="ml-2.5 align-middle font-mono text-xs font-medium text-yellow-300/95">
                  {totalAudience.toLocaleString()} AUDIENCE
                </span>
              )}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCheckGmail}
            disabled={checkingInbox}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/25 bg-[#061420]/90 px-3 py-1.5 text-xs font-medium text-cyan-200 transition hover:border-cyan-400/55 disabled:opacity-50"
          >
            <Mail className="h-3.5 w-3.5" />
            {checkingInbox ? "Scanning..." : "Check Brand Deals"}
          </button>
          <button
            type="button"
            onClick={onRefreshStats}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/25 bg-[#061420]/90 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/55 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Sync Live
          </button>
          <button
            type="button"
            onClick={onCreateProject}
            className="hud-cta inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" /> New Project
          </button>
        </div>
      </div>

      {/* HOLOGRAPHIC JARVIS CONSTELLATION STAGE (Desktop spatial map) */}
      <div className="relative z-10 hidden h-[370px] w-full select-none md:block">
        {/* Background SVG Radar Rings + Sweeping Scanner + Neural Energy Conduits */}
        <svg
          viewBox="0 0 1000 370"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <radialGradient id="jarvisCoreGlow" cx="50%" cy="46%" r="36%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#1d4ed8" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#030b14" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="radarSweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.18" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="1000" height="370" fill="url(#jarvisCoreGlow)" />

          {/* Concentric holographic radar ellipses centered on Director (500, 140) */}
          <circle
            cx="500"
            cy="140"
            r="138"
            fill="none"
            stroke="rgba(34,211,238,0.12)"
            strokeWidth="1"
            strokeDasharray="4 8"
          />
          <circle
            cx="500"
            cy="140"
            r="225"
            fill="none"
            stroke="rgba(56,189,248,0.09)"
            strokeWidth="1"
          />
          <circle
            cx="500"
            cy="140"
            r="340"
            fill="none"
            stroke="rgba(56,189,248,0.07)"
            strokeWidth="1"
            strokeDasharray="2 10"
          />

          {/* Faint horizontal & vertical targeting crosshairs */}
          <line
            x1="40"
            y1="140"
            x2="960"
            y2="140"
            stroke="rgba(56,189,248,0.06)"
            strokeWidth="1"
          />
          <line
            x1="500"
            y1="12"
            x2="500"
            y2="358"
            stroke="rgba(56,189,248,0.06)"
            strokeWidth="1"
          />

          {/* Neural Energy Beams connecting Director (500, 140) to every Specialist Agent */}
          {specialists.map((agent) => {
            const pos = NODE_POSITIONS[agent.id];
            const isHighlighted = selectedId === agent.id || agent.active || agent.alerting;
            return (
              <g key={`beam-${agent.id}`}>
                {/* Base subtle conduit */}
                <line
                  x1={500}
                  y1={140}
                  x2={pos.svgX}
                  y2={pos.svgY}
                  stroke={agent.accentHex}
                  strokeOpacity={isHighlighted ? 0.35 : 0.14}
                  strokeWidth={isHighlighted ? 2 : 1.2}
                />
                {/* Animated data-packet pulse line */}
                <line
                  x1={500}
                  y1={140}
                  x2={pos.svgX}
                  y2={pos.svgY}
                  stroke={agent.accentHex}
                  strokeOpacity={isHighlighted ? 0.9 : 0.42}
                  strokeWidth={isHighlighted ? 2.4 : 1.5}
                  strokeDasharray="8 16"
                  strokeLinecap="round"
                  className={
                    agent.active || agent.alerting
                      ? "animate-jarvis-beam-fast"
                      : "animate-jarvis-beam"
                  }
                />
                {/* Junction nodes */}
                <circle
                  cx={pos.svgX}
                  cy={pos.svgY}
                  r={isHighlighted ? 5 : 3.5}
                  fill={agent.accentHex}
                  opacity={isHighlighted ? 0.9 : 0.45}
                />
              </g>
            );
          })}
        </svg>

        {/* Faint ambient HUD telemetry labels in corners of the stage */}
        <div className="pointer-events-none absolute left-4 top-3 font-mono text-[9px] uppercase tracking-widest text-cyan-400/45">
          <div>NODES: 6/6 SYNCED</div>
          <div>ENGINE: CLAUDE PRO + CHATGPT PLUS</div>
        </div>
        <div className="pointer-events-none absolute right-4 top-3 text-right font-mono text-[9px] uppercase tracking-widest text-cyan-400/45">
          <div>LOCAL RUNTIME · $0.00 API</div>
          <div>AUTO-WATCH: ACTIVE</div>
        </div>

        {/* CENTERPIECE: DIRECTOR ARC-REACTOR CORE */}
        <button
          type="button"
          onMouseEnter={() => setSelectedId("director")}
          onClick={onOpenDirector}
          style={{ left: "50%", top: "37%" }}
          className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
        >
          <div className="relative flex h-44 w-44 items-center justify-center">
            {/* Outer sweeping radar sector */}
            <svg
              viewBox="0 0 200 200"
              className="animate-jarvis-sweep pointer-events-none absolute inset-0 h-full w-full"
            >
              <circle
                cx="100"
                cy="100"
                r="92"
                fill="none"
                stroke="rgba(34,211,238,0.26)"
                strokeWidth="1.2"
                strokeDasharray="4 6"
              />
              <path
                d="M 100 8 A 92 92 0 0 1 180 54"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M 100 192 A 92 92 0 0 1 20 146"
                fill="none"
                stroke="#facc15"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.85"
              />
            </svg>

            {/* Middle counter-rotating Stark telemetry ring */}
            <svg
              viewBox="0 0 200 200"
              className="animate-hud-spin-rev pointer-events-none absolute inset-2.5 h-[calc(100%-20px)] w-[calc(100%-20px)]"
            >
              <circle
                cx="100"
                cy="100"
                r="82"
                fill="none"
                stroke="rgba(183,148,244,0.42)"
                strokeWidth="1.8"
                strokeDasharray="18 10 4 10"
              />
              <path
                d="M 38 42 A 82 82 0 0 1 162 42"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>

            {/* Inner glowing arc halo */}
            <div
              className={`pointer-events-none absolute h-24 w-24 rounded-full bg-gradient-to-br from-cyan-400/30 via-purple-400/30 to-yellow-300/20 blur-xl transition group-hover:scale-110 ${
                directorActive ? "animate-pulse" : ""
              }`}
            />

            {/* Core glass medallion + Director buddy */}
            <div className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border border-cyan-300/50 bg-[#071625]/90 shadow-[0_0_32px_rgba(34,211,238,0.28)] transition group-hover:scale-105 group-hover:border-yellow-300/70">
              <AgentAvatar
                persona="director"
                size={54}
                working={directorActive}
              />
            </div>

            {/* Floating Director Title Pill */}
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-purple-400/45 bg-[#061321]/95 px-3 py-0.5 shadow-[0_0_16px_rgba(183,148,244,0.25)]">
              <span className="text-[11px] font-bold tracking-wide text-white">
                Director
              </span>
              <span className="ml-1.5 font-mono text-[9px] uppercase text-cyan-300">
                HEAD AGENT
              </span>
            </div>
          </div>
        </button>

        {/* 5 ORBITING SPECIALIST AGENT BUDDY PODS */}
        {specialists.map((agent) => {
          const pos = NODE_POSITIONS[agent.id];
          const isSelected = selectedId === agent.id;
          return (
            <button
              key={agent.id}
              type="button"
              onMouseEnter={() => setSelectedId(agent.id)}
              onClick={agent.onAction}
              style={{
                left: `${pos.xPct}%`,
                top: `${pos.yPct}%`,
              }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
            >
              <div
                style={{
                  animationDelay: pos.floatDelay,
                  borderColor: isSelected
                    ? agent.accentHex
                    : agent.alerting
                    ? `${agent.accentHex}99`
                    : "rgba(56,189,248,0.24)",
                  boxShadow: isSelected || agent.alerting
                    ? `0 0 24px ${agent.accentHex}33, inset 0 0 14px ${agent.accentHex}14`
                    : "0 8px 24px rgba(0,0,0,0.45)",
                }}
                className="animate-jarvis-float flex w-[216px] items-center gap-3 rounded-2xl border bg-[#061422]/90 px-3.5 py-2.5 text-left backdrop-blur-md transition duration-200 hover:scale-[1.03]"
              >
                <div className="relative shrink-0">
                  <AgentAvatar
                    persona={agent.id}
                    size={38}
                    working={agent.active || Boolean(agent.alerting)}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-bold text-white">
                      {agent.name}
                    </span>
                    {agent.badge && (
                      <span
                        style={{
                          borderColor: `${agent.accentHex}66`,
                          color: agent.accentHex,
                          backgroundColor: `${agent.accentHex}18`,
                        }}
                        className="shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-semibold"
                      >
                        {agent.badge}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[10px] font-medium text-cyan-200/85">
                    {agent.statusText}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[9px] text-slate-400">
                    {agent.modelLabel}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* MOBILE / COMPACT FALLBACK GRID (< md screens) */}
      <div className="relative z-10 grid grid-cols-2 gap-2.5 p-4 md:hidden">
        {agents.map((agent) => (
          <button
            key={agent.id}
            type="button"
            onClick={agent.onAction}
            className="flex items-center gap-2.5 rounded-xl border border-cyan-400/20 bg-[#061422]/90 p-2.5 text-left"
          >
            <AgentAvatar
              persona={agent.id}
              size={32}
              working={agent.active || Boolean(agent.alerting)}
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">
                {agent.name}
              </div>
              <div className="truncate text-[10px] text-cyan-300/80">
                {agent.statusText}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* BOTTOM LIVE J.A.R.V.I.S. TELEMETRY READOUT STRIP */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-cyan-400/15 bg-[#040e19]/85 px-5 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          {/* Live animated telemetry equalizer bars */}
          <div className="flex h-4 items-end gap-0.5">
            {[0, 0.2, 0.4, 0.15, 0.35].map((delay, idx) => (
              <span
                key={idx}
                style={{
                  animationDelay: `${delay}s`,
                  backgroundColor: selectedAgent?.accentHex || "#22d3ee",
                }}
                className="animate-jarvis-eq h-full w-1 rounded-full opacity-85"
              />
            ))}
          </div>
          <div className="min-w-0 text-xs">
            <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
              {selectedAgent?.name || "Director"} · {selectedAgent?.role || "Head Agent"}:
            </span>{" "}
            <span className="text-slate-200">
              {selectedAgent?.detailText || activeHeadline}
            </span>
          </div>
        </div>

        {selectedAgent && (
          <button
            type="button"
            onClick={selectedAgent.onAction}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-400/20"
          >
            {selectedAgent.ctaLabel}
            <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>
    </section>
  );
}
