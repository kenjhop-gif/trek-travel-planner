"use client";

import { Check, Palette } from "lucide-react";
import { THEMES } from "@/lib/themes";
import { useTheme } from "./theme-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const active = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 rounded-full px-3 h-9"
          aria-label="Switch color theme"
        >
          <span
            className="h-3 w-3 rounded-full border border-black/15 shrink-0"
            style={{ backgroundColor: active.swatches.accent }}
          />
          <Palette className="h-3.5 w-3.5 text-[var(--trek-muted)] hidden sm:inline" />
          <span className="hidden md:inline text-xs font-medium">{active.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-2">
        <div className="px-2 py-1.5 text-xs font-medium text-[var(--trek-muted)]">
          Editorial Palette
        </div>
        {THEMES.map((item) => {
          const isSelected = item.id === theme;
          return (
            <DropdownMenuItem
              key={item.id}
              onClick={() => setTheme(item.id)}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex -space-x-1 shrink-0">
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: item.swatches.bg }}
                  />
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: item.swatches.accent }}
                  />
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: item.swatches.secondary }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium leading-tight truncate">
                    {item.name}
                  </div>
                  <div className="text-xs text-[var(--trek-muted)] truncate">
                    {item.subtitle}
                  </div>
                </div>
              </div>
              {isSelected && <Check className="h-4 w-4 text-[var(--trek-accent)] shrink-0" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
