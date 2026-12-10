"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Mic, MicOff, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { cn, splitVoiceTranscript } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface VoiceListInputProps {
  onAddItems: (items: string[]) => Promise<void>;
}

export function VoiceListInput({ onAddItems }: VoiceListInputProps) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [removedIndices, setRemovedIndices] = useState<number[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    setSupported(Boolean(getSpeechRecognitionCtor()));
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const parsedItems = useMemo(() => {
    const split = splitVoiceTranscript(transcript);
    return split.filter((_, idx) => !removedIndices.includes(idx));
  }, [removedIndices, transcript]);

  function startListening() {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      toast.error("Speech recognition is unavailable in this browser");
      return;
    }

    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onresult = (event) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + " ";
        }
        setTranscript(combined.trim());
        setRemovedIndices([]);
      };

      rec.onerror = (err) => {
        setListening(false);
        if (err.error && err.error !== "aborted" && err.error !== "no-speech") {
          toast.error(`Microphone error: ${err.error}`);
        }
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
      setRemovedIndices([]);
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      toast.error("Unable to start microphone");
    }
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  async function handleCommit() {
    if (parsedItems.length === 0) return;
    if (listening) stopListening();
    await onAddItems(parsedItems);
    toast.success(
      `Added ${parsedItems.length} ${parsedItems.length === 1 ? "item" : "items"}`
    );
    setTranscript("");
    setRemovedIndices([]);
  }

  return (
    <div className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            {listening && (
              <span className="absolute inset-0 rounded-full bg-[var(--trek-accent)] opacity-40 animate-ping" />
            )}
            <button
              type="button"
              onClick={listening ? stopListening : startListening}
              aria-label={listening ? "Stop voice capture" : "Start voice capture"}
              className={cn(
                "relative flex h-11 w-11 items-center justify-center rounded-full border shadow-sm transition-[background-color,border-color,color,transform] cursor-pointer",
                listening
                  ? "border-[var(--trek-accent)] bg-[var(--trek-accent)] text-[var(--trek-accent-fg)] scale-105"
                  : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-accent)] hover:border-[var(--trek-accent)]"
              )}
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
              <span>Voice-to-List Capture</span>
            </div>
            <p className="text-xs text-[var(--trek-muted)]">
              {listening
                ? "Listening… say items separated by commas or \"and\""
                : supported
                  ? "Tap the mic and say e.g. \"rain jacket, trail shoes, and universal adapter\""
                  : "Type or paste comma/\"and\"-separated items below to smart-split"}
            </p>
          </div>
        </div>

        {transcript.trim() && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              if (listening) stopListening();
              setTranscript("");
              setRemovedIndices([]);
            }}
          >
            Clear
          </Button>
        )}
      </div>

      {/* Live Transcript / Manual Smart-Split Input */}
      <Input
        value={transcript}
        onChange={(e) => {
          setTranscript(e.target.value);
          setRemovedIndices([]);
        }}
        placeholder="Live transcript preview (or type: rain jacket, trail shoes, and adapter)"
        className="bg-[var(--trek-surface)] text-sm"
      />

      {/* Smart-Split Preview Chips */}
      {parsedItems.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {splitVoiceTranscript(transcript).map((item, idx) => {
              if (removedIndices.includes(idx)) return null;
              return (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--trek-border)] bg-[var(--trek-surface)] px-3 py-1 text-xs font-medium"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() => setRemovedIndices((prev) => [...prev, idx])}
                    className="text-[var(--trek-muted)] hover:text-[var(--trek-text)] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })}
          </div>

          <Button type="button" size="sm" onClick={handleCommit}>
            <Plus className="h-4 w-4" />
            Add {parsedItems.length} {parsedItems.length === 1 ? "Item" : "Items"} to List
          </Button>
        </div>
      )}
    </div>
  );
}
