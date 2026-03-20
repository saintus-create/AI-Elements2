import Vapi from "@vapi-ai/web";
import { useCallback, useEffect, useRef, useState } from "react";

export type CallStatus = "idle" | "connecting" | "active" | "ending";

export interface Message {
  role: "user" | "assistant";
  text: string;
}

const VAPI_PUBLIC_KEY = import.meta.env.VITE_VAPI_PUBLIC_KEY as string;

export function useVapi(assistantId: string) {
  const vapiRef = useRef<Vapi | null>(null);
  const [status, setStatus] = useState<CallStatus>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!VAPI_PUBLIC_KEY) {
      setError("Vapi public key is not configured.");
      return;
    }

    const vapi = new Vapi(VAPI_PUBLIC_KEY);
    vapiRef.current = vapi;

    vapi.on("call-start", () => {
      setStatus("active");
      setError(null);
    });

    vapi.on("call-end", () => {
      setStatus("idle");
      setVolumeLevel(0);
    });

    vapi.on("speech-start", () => {});
    vapi.on("speech-end", () => {});

    vapi.on("volume-level", (level: number) => {
      setVolumeLevel(level);
    });

    vapi.on("message", (msg: { type: string; role?: string; transcript?: string; transcriptType?: string }) => {
      if (msg.type === "transcript" && msg.transcriptType === "final" && msg.role && msg.transcript) {
        const role = msg.role as "user" | "assistant";
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.role === role) {
            return [...prev.slice(0, -1), { role, text: last.text + " " + msg.transcript }];
          }
          return [...prev, { role, text: msg.transcript! }];
        });
      }
    });

    vapi.on("error", (err: Error) => {
      console.error("Vapi error:", err);
      setError(err?.message ?? "An error occurred");
      setStatus("idle");
    });

    return () => {
      vapi.stop();
    };
  }, []);

  const start = useCallback(async () => {
    if (!vapiRef.current || !assistantId) return;
    setStatus("connecting");
    setMessages([]);
    setError(null);
    try {
      await vapiRef.current.start(assistantId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to start call";
      setError(msg);
      setStatus("idle");
    }
  }, [assistantId]);

  const stop = useCallback(() => {
    if (!vapiRef.current) return;
    setStatus("ending");
    vapiRef.current.stop();
  }, []);

  const toggleMute = useCallback(() => {
    if (!vapiRef.current) return;
    const next = !isMuted;
    vapiRef.current.setMuted(next);
    setIsMuted(next);
  }, [isMuted]);

  return { status, isMuted, messages, volumeLevel, error, start, stop, toggleMute };
}
