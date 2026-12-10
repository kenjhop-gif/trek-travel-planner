"use client";

import React, { useMemo, useState } from "react";
import { Plus, Trash2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { getCuratedPhrases, getLanguageDisplayName } from "@/lib/phrases-data";
import { useTrek } from "@/lib/store";
import { Trip } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input, Label, Select } from "./ui/input";

interface PhrasebookSectionProps {
  trip: Trip;
}

const CATEGORIES = ["All", "Basics", "Dining", "Getting Around", "Emergencies", "Custom"];

export function PhrasebookSection({ trip }: PhrasebookSectionProps) {
  const { getCustomPhrasesForTrip, createCustomPhrase, deleteCustomPhrase } = useTrek();
  const customPhrases = getCustomPhrasesForTrip(trip.id);
  const curated = useMemo(() => getCuratedPhrases(trip.local_language), [trip.local_language]);
  const langName = getLanguageDisplayName(trip.local_language);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [english, setEnglish] = useState("");
  const [localText, setLocalText] = useState("");
  const [phonetic, setPhonetic] = useState("");
  const [category, setCategory] = useState("Custom");

  const combined = useMemo(() => {
    const customMapped = customPhrases.map((p) => ({
      id: p.id,
      category: p.category || "Custom",
      english: p.english,
      local_text: p.local_text,
      phonetic: p.phonetic,
      isCustom: true,
    }));
    const curatedMapped = curated.map((p) => ({
      ...p,
      isCustom: false,
    }));
    const all = [...customMapped, ...curatedMapped];

    if (selectedCategory === "All") return all;
    if (selectedCategory === "Custom") return customMapped;
    return all.filter((p) => p.category === selectedCategory);
  }, [curated, customPhrases, selectedCategory]);

  function speakPhrase(id: string, text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("Speech playback is not supported in this browser");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = trip.local_language || "en-US";
    utterance.rate = 0.92;
    utterance.onstart = () => setSpeakingId(id);
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  }

  async function handleAddPhrase(e: React.FormEvent) {
    e.preventDefault();
    if (!english.trim() || !localText.trim()) {
      toast.error("Enter both English and local phrase text");
      return;
    }
    await createCustomPhrase({
      trip_id: trip.id,
      category,
      english: english.trim(),
      local_text: localText.trim(),
      phonetic: phonetic.trim() || null,
    });
    setEnglish("");
    setLocalText("");
    setPhonetic("");
    setShowAddForm(false);
    toast.success("Custom phrase saved");
  }

  return (
    <section className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-serif text-xl font-semibold">Destination Phrasebook</h3>
            <Badge variant="subtle" className="font-mono">
              {langName} · {trip.local_language}
            </Badge>
          </div>
          <p className="text-xs text-[var(--trek-muted)] mt-0.5">
            Tap any speaker button for instant audio pronunciation via speech synthesis.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAddForm((prev) => !prev)}
        >
          <Plus className="h-4 w-4" />
          Add Custom Phrase
        </Button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddPhrase}
          className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="phrase-en">English Meaning</Label>
              <Input
                id="phrase-en"
                placeholder="e.g., No cilantro, please"
                value={english}
                onChange={(e) => setEnglish(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="phrase-local">Local Text ({langName})</Label>
              <Input
                id="phrase-local"
                placeholder="e.g., Sem coentros, por favor"
                value={localText}
                onChange={(e) => setLocalText(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="phrase-phonetic">Phonetic Hint (optional)</Label>
              <Input
                id="phrase-phonetic"
                placeholder="e.g., saym kwen-troosh"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="phrase-cat">Category</Label>
              <Select
                id="phrase-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Custom">Custom</option>
                <option value="Basics">Basics</option>
                <option value="Dining">Dining</option>
                <option value="Getting Around">Getting Around</option>
                <option value="Emergencies">Emergencies</option>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Phrase
            </Button>
          </div>
        </form>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium border transition-[background-color,border-color,color] cursor-pointer",
                active
                  ? "border-[var(--trek-accent)] bg-[var(--trek-accent)] text-[var(--trek-accent-fg)]"
                  : "border-[var(--trek-border)] bg-[var(--trek-bg)] text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
              )}
            >
              {cat}
              {cat === "Custom" && customPhrases.length > 0
                ? ` (${customPhrases.length})`
                : ""}
            </button>
          );
        })}
      </div>

      {/* Phrase Cards */}
      {combined.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--trek-border)] p-6 text-center text-xs text-[var(--trek-muted)]">
          No phrases in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {combined.map((phrase) => {
            const isSpeaking = speakingId === phrase.id;
            return (
              <div
                key={phrase.id}
                className={cn(
                  "rounded-xl border bg-[var(--trek-bg)] p-4 flex items-start justify-between gap-3 transition-[border-color]",
                  isSpeaking
                    ? "border-[var(--trek-accent)]"
                    : "border-[var(--trek-border)]"
                )}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-[var(--trek-muted)]">
                      {phrase.category}
                    </span>
                    {phrase.isCustom && (
                      <Badge variant="accent" className="text-[10px] px-1.5 py-0">
                        Pinned
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-[var(--trek-muted)]">{phrase.english}</div>
                  <div className="font-serif text-base font-semibold leading-snug">
                    {phrase.local_text}
                  </div>
                  {phrase.phonetic && (
                    <div className="font-mono text-[11px] text-[var(--trek-muted)]">
                      {phrase.phonetic}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant={isSpeaking ? "primary" : "outline"}
                    size="icon"
                    onClick={() => speakPhrase(phrase.id, phrase.local_text)}
                    aria-label={`Speak "${phrase.local_text}"`}
                    title="Tap to speak"
                    className="h-9 w-9 rounded-full"
                  >
                    <Volume2 className="h-4 w-4" />
                  </Button>
                  {phrase.isCustom && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        deleteCustomPhrase(phrase.id);
                        toast.success("Phrase removed");
                      }}
                      aria-label="Delete custom phrase"
                      className="h-8 w-8 text-red-600 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
