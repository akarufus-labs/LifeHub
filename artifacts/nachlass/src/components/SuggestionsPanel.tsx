import React, { useState, useMemo } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useListSuggestions, useListItems, ItemStatus } from "@workspace/api-client-react";
import type { Suggestion } from "@workspace/api-client-react";
import { IconMapper } from "./IconMapper";
import { Button } from "@/components/ui/button";
import { Plus, ChevronDown, Check } from "lucide-react";
import { useAppMutations } from "@/hooks/use-app-mutations";
import { cn } from "@/lib/utils";

interface CategoryGroup {
  categoryId: number;
  categoryName: string;
  categoryIcon: string;
  suggestions: Suggestion[];
}

interface SuggestionsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  personId: number;
}

export function SuggestionsPanel({ open, onOpenChange, personId }: SuggestionsPanelProps) {
  const { data: suggestions = [], isLoading } = useListSuggestions({ personId });
  const { data: items = [] } = useListItems({ personId });
  const { createItem, isCreating } = useAppMutations();
  const [openCategories, setOpenCategories] = useState<Set<number>>(new Set());

  const addedKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const item of items) {
      keys.add(`${item.categoryId}::${item.title}`);
    }
    return keys;
  }, [items]);

  const isSuggestionAdded = (suggestion: Suggestion) => {
    return addedKeys.has(`${suggestion.categoryId}::${suggestion.title}`);
  };

  const groupedSuggestions = useMemo<CategoryGroup[]>(() => {
    const map = new Map<number, CategoryGroup>();
    for (const s of suggestions) {
      let group = map.get(s.categoryId);
      if (!group) {
        group = {
          categoryId: s.categoryId,
          categoryName: s.categoryName,
          categoryIcon: s.categoryIcon,
          suggestions: [],
        };
        map.set(s.categoryId, group);
      }
      group.suggestions.push(s);
    }
    return Array.from(map.values());
  }, [suggestions]);

  const toggleCategory = (categoryId: number) => {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  const handleAddSuggestion = async (suggestion: Suggestion) => {
    await createItem({
      data: {
        personId,
        categoryId: suggestion.categoryId,
        title: suggestion.title,
        notes: suggestion.description,
        status: ItemStatus.todo,
      }
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md bg-slate-50 border-l-0 shadow-2xl overflow-y-auto">
        <SheetHeader className="mb-6 text-left">
          <SheetTitle className="text-2xl font-display text-primary">Vorschläge</SheetTitle>
          <SheetDescription className="text-slate-500">
            Häufige Aufgaben, an die Sie denken sollten. Klicken Sie auf "+", um sie Ihrer Liste hinzuzufügen.
          </SheetDescription>
        </SheetHeader>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="animate-pulse bg-white p-4 rounded-2xl h-16 border border-slate-100"></div>
            ))}
          </div>
        ) : (
          <div className="space-y-3 pb-10">
            {groupedSuggestions.length === 0 ? (
              <div className="text-center py-10 px-4 bg-white rounded-2xl border border-slate-100">
                <p className="text-slate-500">Keine weiteren Vorschläge für diese Person verfügbar.</p>
              </div>
            ) : (
              groupedSuggestions.map((group) => {
                const isOpen = openCategories.has(group.categoryId);
                const addedCount = group.suggestions.filter(isSuggestionAdded).length;
                return (
                  <div key={group.categoryId} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleCategory(group.categoryId)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="p-2.5 rounded-xl bg-slate-50 text-slate-500 flex-shrink-0">
                        <IconMapper name={group.categoryIcon} className="w-5 h-5" />
                      </div>
                      <span className="flex-1 font-semibold text-slate-800 text-sm">
                        {group.categoryName}
                      </span>
                      <span className="text-xs font-medium text-slate-400 bg-slate-100 rounded-full px-2 py-0.5 flex-shrink-0">
                        {addedCount}/{group.suggestions.length}
                      </span>
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 text-slate-400 transition-transform duration-200 flex-shrink-0",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>

                    <div
                      className={cn(
                        "grid transition-[grid-template-rows] duration-200 ease-in-out",
                        isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="px-4 pb-3 space-y-2">
                          {group.suggestions.map((suggestion) => {
                            const added = isSuggestionAdded(suggestion);
                            return (
                              <div
                                key={suggestion.id}
                                className={cn(
                                  "flex items-start gap-3 p-3 rounded-xl transition-colors",
                                  added
                                    ? "bg-green-50/60 opacity-75"
                                    : "bg-slate-50 hover:bg-slate-100"
                                )}
                              >
                                <div className="flex-1 min-w-0">
                                  <h4 className={cn(
                                    "font-semibold text-sm mb-1",
                                    added ? "text-slate-500" : "text-slate-800"
                                  )}>{suggestion.title}</h4>
                                  <p className="text-xs text-slate-500 line-clamp-2">{suggestion.description}</p>
                                </div>
                                {added ? (
                                  <div className="flex-shrink-0 text-green-600 rounded-full h-8 w-8 flex items-center justify-center">
                                    <Check className="w-4 h-4" />
                                  </div>
                                ) : (
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => handleAddSuggestion(suggestion)}
                                    disabled={isCreating}
                                    className="flex-shrink-0 text-primary hover:text-primary hover:bg-primary/10 rounded-full h-8 w-8"
                                  >
                                    <Plus className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
