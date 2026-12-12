"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BookmarkPlus,
  Check,
  CheckSquare,
  Download,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useTrek } from "@/lib/store";
import { cn } from "@/lib/utils";
import { VoiceListInput } from "./voice-list-input";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Input } from "./ui/input";

interface ListsTabProps {
  tripId: string;
}

export function ListsTab({ tripId }: ListsTabProps) {
  const {
    getListsForTrip,
    getTemplateLists,
    getItemsForList,
    createList,
    renameList,
    deleteList,
    saveListAsTemplate,
    importTemplateToTrip,
    addListItem,
    addListItemsBatch,
    toggleListItem,
    deleteListItem,
  } = useTrek();

  const tripLists = getListsForTrip(tripId);
  const templates = getTemplateLists();

  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [newListTitle, setNewListTitle] = useState("");
  const [newItemLabel, setNewItemLabel] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");

  useEffect(() => {
    if (tripLists.length === 0) {
      setActiveListId(null);
      return;
    }
    if (!activeListId || !tripLists.some((l) => l.id === activeListId)) {
      setActiveListId(tripLists[0].id);
    }
  }, [activeListId, tripLists]);

  const activeList = useMemo(
    () => tripLists.find((l) => l.id === activeListId) ?? null,
    [activeListId, tripLists]
  );

  const items = useMemo(
    () => (activeList ? getItemsForList(activeList.id) : []),
    [activeList, getItemsForList]
  );

  useEffect(() => {
    setIsRenaming(false);
  }, [activeListId]);

  const completedCount = items.filter((i) => i.checked).length;
  const progressPct =
    items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  function getNextBlankListTitle(): string {
    const existing = new Set(tripLists.map((l) => l.title.toLowerCase()));
    if (!existing.has("untitled list")) return "Untitled List";
    let n = 2;
    while (existing.has(`untitled list ${n}`)) {
      n += 1;
    }
    return `Untitled List ${n}`;
  }

  async function handleCreateList(e: React.FormEvent) {
    e.preventDefault();
    const title = newListTitle.trim() || getNextBlankListTitle();
    const created = await createList(title, tripId);
    setNewListTitle("");
    setActiveListId(created.id);
    toast.success(`Created list "${created.title}"`);
  }

  async function handleCreateBlankList() {
    const title = getNextBlankListTitle();
    const created = await createList(title, tripId);
    setActiveListId(created.id);
    toast.success(`Created list "${created.title}"`);
  }

  function startRenaming() {
    if (!activeList) return;
    setRenameDraft(activeList.title);
    setIsRenaming(true);
  }

  async function handleSaveRename(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!activeList) return;
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setIsRenaming(false);
      return;
    }
    if (trimmed !== activeList.title) {
      await renameList(activeList.id, trimmed);
      toast.success(`Renamed list to "${trimmed}"`);
    }
    setIsRenaming(false);
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!activeList || !newItemLabel.trim()) return;
    await addListItem(activeList.id, newItemLabel.trim());
    setNewItemLabel("");
  }

  async function handleSaveTemplate() {
    if (!activeList) return;
    const tpl = await saveListAsTemplate(activeList.id);
    if (tpl) {
      toast.success(`Saved "${tpl.title}" as reusable template`);
    }
  }

  async function handleImportTemplate(templateId: string) {
    const imported = await importTemplateToTrip(templateId, tripId);
    if (imported) {
      setActiveListId(imported.id);
      toast.success(`Imported "${imported.title}"`);
    }
  }

  async function handleDeleteList() {
    if (!activeList) return;
    const title = activeList.title;
    await deleteList(activeList.id);
    toast.success(`Deleted list "${title}"`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Packing & Checklists</h2>
          <p className="text-sm text-[var(--trek-muted)]">
            Create unlimited lists, import reusable templates, or dictate items hands-free.
          </p>
        </div>

        {templates.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" />
                Import Template ({templates.length})
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              {templates.map((tpl) => {
                const count = getItemsForList(tpl.id).length;
                return (
                  <DropdownMenuItem
                    key={tpl.id}
                    onClick={() => handleImportTemplate(tpl.id)}
                    className="justify-between"
                  >
                    <span className="truncate">{tpl.title}</span>
                    <span className="font-mono text-xs text-[var(--trek-muted)]">
                      {count}
                    </span>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Create New List & List Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tripLists.map((list) => {
            const listIts = getItemsForList(list.id);
            const done = listIts.filter((i) => i.checked).length;
            const active = list.id === activeList?.id;
            return (
              <button
                key={list.id}
                type="button"
                onClick={() => setActiveListId(list.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-[background-color,border-color,color] cursor-pointer",
                  active
                    ? "border-[var(--trek-accent)] bg-[var(--trek-accent)] text-[var(--trek-accent-fg)] shadow-sm"
                    : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
                )}
              >
                <span>{list.title}</span>
                <span
                  className={cn(
                    "font-mono text-xs",
                    active ? "opacity-90" : "text-[var(--trek-muted)]"
                  )}
                >
                  {done}/{listIts.length}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCreateList} className="flex items-center gap-2">
          <Input
            value={newListTitle}
            onChange={(e) => setNewListTitle(e.target.value)}
            placeholder="New list name..."
            className="h-9 flex-1 sm:w-44 text-sm"
          />
          <Button type="submit" variant="outline" size="sm" className="h-9 shrink-0">
            <Plus className="h-4 w-4" />
            New List
          </Button>
        </form>
      </div>

      {/* Active List Card */}
      {!activeList ? (
        <div className="rounded-2xl border border-dashed border-[var(--trek-border)] bg-[var(--trek-surface)] p-10 text-center space-y-4">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--trek-surface-subtle)] text-[var(--trek-accent)]">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-serif text-lg font-semibold">No checklists for this trip yet</h3>
            <p className="text-sm text-[var(--trek-muted)] max-w-md mx-auto">
              Create a blank checklist or import a reusable template to start organizing.
            </p>
          </div>
          <Button type="button" onClick={handleCreateBlankList}>
            <Plus className="h-4 w-4" />
            Create Blank List
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-5 shadow-sm">
          {/* Header & Progress Bar */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {isRenaming ? (
                  <form onSubmit={handleSaveRename} className="flex items-center gap-1.5">
                    <Input
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          setIsRenaming(false);
                        }
                      }}
                      autoFocus
                      className="h-8 w-44 sm:w-56 text-sm"
                      aria-label="List name"
                    />
                    <Button
                      type="submit"
                      variant="outline"
                      size="icon"
                      aria-label="Save list name"
                      className="h-8 w-8"
                    >
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsRenaming(false)}
                      aria-label="Cancel rename"
                      className="h-8 w-8"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={startRenaming}
                      className="font-serif text-xl font-semibold text-left hover:text-[var(--trek-accent)] transition-[color] cursor-pointer truncate"
                      title="Click to rename list"
                    >
                      {activeList.title}
                    </button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={startRenaming}
                      aria-label={`Rename ${activeList.title}`}
                      className="h-7 w-7 text-[var(--trek-muted)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </>
                )}
                <Badge variant="subtle" className="font-mono">
                  {completedCount} / {items.length} completed
                </Badge>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={handleSaveTemplate}
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Save as Template
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleDeleteList}
                  aria-label={`Delete ${activeList.title}`}
                  className="h-8 w-8 text-red-600 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--trek-surface-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--trek-accent)] transition-[transform] duration-300 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>

          {/* Voice-to-List Capture */}
          <VoiceListInput
            onAddItems={async (labels) => {
              await addListItemsBatch(activeList.id, labels);
            }}
          />

          {/* Quick Single-Item Add */}
          <form onSubmit={handleAddItem} className="flex items-center gap-2">
            <Input
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder={`Add item to ${activeList.title}...`}
            />
            <Button type="submit" size="md">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>

          {/* Items Checklist */}
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--trek-border)] p-6 text-center text-xs text-[var(--trek-muted)]">
              This list is empty. Add an item above or tap the microphone to dictate multiple
              items at once.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--trek-border)] rounded-xl border border-[var(--trek-border)] overflow-hidden">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 bg-[var(--trek-bg)] px-4 py-3 hover:bg-[var(--trek-surface-subtle)]/60 transition-[background-color]"
                >
                  <button
                    type="button"
                    onClick={() => toggleListItem(item.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-[background-color,border-color]",
                        item.checked
                          ? "border-[var(--trek-accent)] bg-[var(--trek-accent)] text-[var(--trek-accent-fg)]"
                          : "border-[var(--trek-border)] bg-[var(--trek-surface)]"
                      )}
                    >
                      {item.checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span
                      className={cn(
                        "text-sm transition-[opacity,color] truncate",
                        item.checked && "line-through text-[var(--trek-muted)] opacity-75"
                      )}
                    >
                      {item.label}
                    </span>
                  </button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteListItem(item.id)}
                    aria-label={`Delete ${item.label}`}
                    className="h-7 w-7 text-[var(--trek-muted)] hover:text-red-600 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
