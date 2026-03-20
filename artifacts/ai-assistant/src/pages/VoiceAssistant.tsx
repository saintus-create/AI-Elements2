import { useState } from "react";
import { useVapi, type CallStatus } from "@/hooks/useVapi";
import { Mic, MicOff, PhoneOff, Phone, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const ENV_ASSISTANT_ID = import.meta.env.VITE_VAPI_ASSISTANT_ID as string;
const ASSISTANT_NAME = import.meta.env.VITE_ASSISTANT_NAME as string || "Riley";

function VolumeRing({ level, active }: { level: number; active: boolean }) {
  const rings = [0, 1, 2];
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      {rings.map((i) => (
        <span
          key={i}
          className={cn(
            "absolute rounded-full border-2 transition-all duration-150",
            active ? "border-emerald-400/40 animate-ping" : "border-transparent"
          )}
          style={{
            width: `${100 + i * 36 + level * 30}%`,
            height: `${100 + i * 36 + level * 30}%`,
            animationDelay: `${i * 0.25}s`,
            animationDuration: "1.8s",
          }}
        />
      ))}
    </div>
  );
}

function StatusLabel({ status }: { status: CallStatus }) {
  const labels: Record<CallStatus, { text: string; color: string }> = {
    idle: { text: "Ready", color: "text-slate-400" },
    connecting: { text: "Connecting…", color: "text-amber-400" },
    active: { text: "In Call", color: "text-emerald-400" },
    ending: { text: "Ending…", color: "text-slate-400" },
  };
  const { text, color } = labels[status];
  return (
    <span className={cn("text-sm font-medium tracking-wide uppercase", color)}>
      {text}
    </span>
  );
}

export default function VoiceAssistant() {
  const [tempId, setTempId] = useState("");
  const assistantId = ENV_ASSISTANT_ID || tempId;

  const { status, isMuted, messages, volumeLevel, error, start, stop, toggleMute } =
    useVapi(assistantId);

  const isActive = status === "active";
  const isConnecting = status === "connecting";
  const isEnding = status === "ending";
  const isBusy = isConnecting || isEnding;
  const canMute = isActive;
  const needsId = !assistantId;

  const handleStart = () => {
    if (needsId) return;
    start();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-between p-6">
      {/* Header */}
      <div className="w-full max-w-lg flex items-center justify-between pt-4">
        <div className="flex items-center gap-2">
          <div className={cn(
            "w-2 h-2 rounded-full",
            isActive ? "bg-emerald-400 animate-pulse" : "bg-slate-600"
          )} />
          <span className="text-slate-400 text-sm font-medium">{ASSISTANT_NAME}</span>
        </div>
        <StatusLabel status={status} />
      </div>

      {/* Center — Orb + Controls */}
      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        {/* Main orb button */}
        <div className="relative flex items-center justify-center w-28 h-28">
          <VolumeRing level={volumeLevel} active={isActive} />
          <button
            onClick={isActive || isEnding ? stop : handleStart}
            disabled={isBusy || needsId}
            className={cn(
              "relative z-10 w-28 h-28 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg",
              "focus:outline-none focus:ring-4 focus:ring-offset-4 focus:ring-offset-slate-950",
              isActive
                ? "bg-rose-500 hover:bg-rose-600 focus:ring-rose-500/50"
                : "bg-emerald-500 hover:bg-emerald-600 focus:ring-emerald-500/50",
              (isBusy || needsId) && "opacity-50 cursor-not-allowed"
            )}
            aria-label={isActive ? "End call" : "Start call"}
          >
            {isConnecting ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : isActive ? (
              <PhoneOff className="w-8 h-8" />
            ) : (
              <Phone className="w-8 h-8" />
            )}
          </button>
        </div>

        {/* Mute button */}
        <button
          onClick={toggleMute}
          disabled={!canMute}
          className={cn(
            "flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200",
            "focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950",
            canMute
              ? isMuted
                ? "bg-rose-900/60 text-rose-300 hover:bg-rose-900 focus:ring-rose-500/50"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700 focus:ring-slate-500/50"
              : "bg-slate-900 text-slate-600 cursor-not-allowed"
          )}
          aria-label={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          {isMuted ? "Muted" : "Mute"}
        </button>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 px-4 py-3 bg-rose-900/40 border border-rose-800 rounded-xl text-rose-300 text-sm max-w-sm text-center">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Assistant ID input — shown when no env var is set */}
        {!ENV_ASSISTANT_ID && !isActive && (
          <div className="w-full max-w-sm flex flex-col gap-3 bg-slate-900 border border-slate-700 rounded-2xl p-5">
            <p className="text-slate-300 text-sm">
              Enter your <strong>Vapi Assistant ID</strong> to start. Create one in your{" "}
              <a
                href="https://dashboard.vapi.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-emerald-400 hover:text-emerald-300"
              >
                Vapi dashboard
              </a>
              .
            </p>
            <input
              value={tempId}
              onChange={(e) => setTempId(e.target.value)}
              placeholder="e.g. abc123-def456-..."
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
            <p className="text-slate-500 text-xs">
              To save this permanently, set{" "}
              <code className="text-slate-400">VAPI_ASSISTANT_ID</code> as a secret.
            </p>
          </div>
        )}
      </div>

      {/* Transcript */}
      <div className="w-full max-w-lg mb-4">
        {messages.length === 0 ? (
          <p className="text-center text-slate-600 text-sm">
            {isActive
              ? "Listening…"
              : needsId
              ? "Enter your Assistant ID above to get started."
              : `Press the button to talk with ${ASSISTANT_NAME}.`}
          </p>
        ) : (
          <div className="flex flex-col gap-3 max-h-60 overflow-y-auto pr-1">
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "px-4 py-2.5 rounded-2xl text-sm max-w-[85%]",
                  m.role === "user"
                    ? "self-end bg-slate-800 text-slate-200"
                    : "self-start bg-emerald-900/40 border border-emerald-800/50 text-emerald-100"
                )}
              >
                {m.text}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
