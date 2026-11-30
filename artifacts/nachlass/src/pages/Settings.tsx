import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  getListCategoriesQueryKey,
  useListSuggestions,
  useUpdateSuggestion,
  useCreateSuggestion,
  useDeleteSuggestion,
  getListSuggestionsQueryKey,
} from "@workspace/api-client-react";
import type { Suggestion } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Plus, Pencil, Trash2, Check, X, ChevronRight, Lightbulb, LogOut } from "lucide-react";
import { PERSON_CATEGORY_OPTIONS, type PersonCategoryValue } from "@/components/PersonEditModal";
import { useAuth } from "@/components/AuthGate";
import { cn } from "@/lib/utils";

const EMOJI_OPTIONS = [
  "🚗", "🏦", "📊", "👴", "🏠", "⚡", "🗑️", "📱", "🌐", "🛡️", "🏛️", "📋",
  "📄", "🔑", "💼", "📝", "💰", "🏥", "📮", "📞", "🌿", "🎗️", "⚖️", "🔐",
  "💳", "🚀", "🏢", "🧾", "📦", "🔧", "🎓", "🌍",
];

function personCategoryLabels(values: readonly string[]): string {
  if (values.length === 0) return "Alle Typen";
  return values
    .map((v) => PERSON_CATEGORY_OPTIONS.find((o) => o.value === v)?.label ?? v)
    .join(", ");
}

interface TypeMultiSelectProps {
  value: PersonCategoryValue[];
  onChange: (value: PersonCategoryValue[]) => void;
}

function TypeMultiSelect({ value, onChange }: TypeMultiSelectProps) {
  const toggle = (type: PersonCategoryValue) => {
    onChange(value.includes(type) ? value.filter((v) => v !== type) : [...value, type]);
  };

  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium text-slate-500">
        Nur für bestimmte Typen anzeigen (leer = für alle Typen)
      </span>
      <div className="flex flex-wrap gap-2">
        {PERSON_CATEGORY_OPTIONS.map((opt) => {
          const selected = value.includes(opt.value);
          const Icon = opt.icon;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                selected
                  ? "bg-primary/10 border-primary/30 text-primary"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface SuggestionRowProps {
  suggestion: Suggestion;
  onDelete: (id: number, title: string) => void;
}

function SuggestionRow({ suggestion, onDelete }: SuggestionRowProps) {
  const queryClient = useQueryClient();
  const updateSuggestion = useUpdateSuggestion();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(suggestion.title);
  const [editDescription, setEditDescription] = useState(suggestion.description);

  const handleSave = async () => {
    if (!editTitle.trim()) return;
    try {
      await updateSuggestion.mutateAsync({
        id: suggestion.id,
        data: { title: editTitle.trim(), description: editDescription.trim() },
      });
      queryClient.invalidateQueries({ queryKey: getListSuggestionsQueryKey() });
      setIsEditing(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCancel = () => {
    setEditTitle(suggestion.title);
    setEditDescription(suggestion.description);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="px-3 py-3 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2">
        <Input
          value={editTitle}
          onChange={e => setEditTitle(e.target.value)}
          onKeyDown={e => { if (e.key === "Escape") handleCancel(); }}
          className="rounded-lg bg-white border-slate-200 text-sm font-medium"
          placeholder="Titel"
          autoFocus
        />
        <Input
          value={editDescription}
          onChange={e => setEditDescription(e.target.value)}
          onKeyDown={e => { if (e.key === "Escape") handleCancel(); }}
          className="rounded-lg bg-white border-slate-200 text-sm"
          placeholder="Beschreibung"
        />
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={handleCancel} className="rounded-lg h-7 text-xs">
            <X className="w-3.5 h-3.5 mr-1" />
            Abbrechen
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={!editTitle.trim() || updateSuggestion.isPending}
            className="rounded-lg h-7 text-xs bg-primary hover:bg-primary/90 text-white"
          >
            <Check className="w-3.5 h-3.5 mr-1" />
            Speichern
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 px-3 py-2.5 rounded-xl bg-amber-50/50 hover:bg-amber-50 transition-colors group">
      <div className="flex-1 min-w-0">
        <span className="text-sm font-medium text-slate-700 block truncate">
          {suggestion.title}
        </span>
        <span className="text-xs text-slate-400 line-clamp-1">
          {suggestion.description}
        </span>
      </div>
      <div className="flex items-center gap-0.5 flex-shrink-0">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setIsEditing(true)}
          className="w-7 h-7 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/5"
          title="Bearbeiten"
        >
          <Pencil className="w-3.5 h-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => onDelete(suggestion.id, suggestion.title)}
          className="w-7 h-7 rounded-lg text-slate-400 hover:text-destructive hover:bg-destructive/5"
          title="Löschen"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

interface CategoryRowProps {
  category: { id: number; name: string; icon: string; personCategories: PersonCategoryValue[] };
  onEdit: (id: number, name: string, icon: string, personCategories: PersonCategoryValue[]) => void;
  onDelete: (id: number, name: string) => void;
}

function CategoryRow({ category, onEdit, onDelete }: CategoryRowProps) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(category.name);
  const [editIcon, setEditIcon] = useState(category.icon);
  const [editPersonCategories, setEditPersonCategories] = useState<PersonCategoryValue[]>(category.personCategories);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [deleteSuggestionTarget, setDeleteSuggestionTarget] = useState<{ id: number; title: string } | null>(null);

  const createSuggestion = useCreateSuggestion();
  const deleteSuggestion = useDeleteSuggestion();

  const { data: allSuggestions = [] } = useListSuggestions(
    undefined,
    { query: { enabled: isExpanded } }
  );

  const categorySuggestions = useMemo(() => {
    return allSuggestions.filter((s: Suggestion) => s.categoryId === category.id);
  }, [allSuggestions, category.id]);

  const handleSave = () => {
    if (editName.trim()) {
      onEdit(category.id, editName.trim(), editIcon, editPersonCategories);
      setIsEditing(false);
      setShowEmojiPicker(false);
    }
  };

  const handleCancel = () => {
    setEditName(category.name);
    setEditIcon(category.icon);
    setEditPersonCategories(category.personCategories);
    setIsEditing(false);
    setShowEmojiPicker(false);
  };

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) return;
    try {
      await createSuggestion.mutateAsync({
        data: {
          categoryId: category.id,
          title: newTaskTitle.trim(),
          description: newTaskDescription.trim(),
        },
      });
      queryClient.invalidateQueries({ queryKey: getListSuggestionsQueryKey() });
      setNewTaskTitle("");
      setNewTaskDescription("");
      setIsAddingTask(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteSuggestion = async () => {
    if (!deleteSuggestionTarget) return;
    try {
      await deleteSuggestion.mutateAsync({ id: deleteSuggestionTarget.id });
      queryClient.invalidateQueries({ queryKey: getListSuggestionsQueryKey() });
    } catch (e) {
      console.error(e);
    }
    setDeleteSuggestionTarget(null);
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
      >
        {isEditing ? (
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowEmojiPicker(v => !v)}
                className="w-12 h-12 rounded-xl border-2 border-dashed border-primary/30 flex items-center justify-center text-2xl hover:bg-primary/5 transition-colors flex-shrink-0"
                title="Emoji wählen"
              >
                {editIcon}
              </button>
              <Input
                value={editName}
                onChange={e => setEditName(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") handleCancel(); }}
                className="rounded-xl bg-slate-50 border-slate-200 flex-1"
                placeholder="Kategoriename"
                autoFocus
              />
            </div>
            {showEmojiPicker && (
              <div className="flex flex-wrap gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                {EMOJI_OPTIONS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => { setEditIcon(emoji); setShowEmojiPicker(false); }}
                    className={`text-2xl w-10 h-10 rounded-lg flex items-center justify-center hover:bg-white transition-colors ${editIcon === emoji ? "bg-primary/10 ring-2 ring-primary/30" : ""}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            <TypeMultiSelect value={editPersonCategories} onChange={setEditPersonCategories} />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={handleCancel} className="rounded-xl h-9">
                <X className="w-4 h-4 mr-1" />
                Abbrechen
              </Button>
              <Button size="sm" onClick={handleSave} disabled={!editName.trim()} className="rounded-xl h-9 bg-primary hover:bg-primary/90 text-white">
                <Check className="w-4 h-4 mr-1" />
                Speichern
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4 px-5 py-4">
              <button
                type="button"
                onClick={() => setIsExpanded(v => !v)}
                className="flex items-center justify-center w-6 h-6 rounded-md hover:bg-slate-100 transition-colors text-slate-400 flex-shrink-0"
              >
                <motion.div
                  animate={{ rotate: isExpanded ? 90 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronRight className="w-4 h-4" />
                </motion.div>
              </button>
              <span className="text-2xl flex-shrink-0">{category.icon}</span>
              <button
                type="button"
                onClick={() => setIsExpanded(v => !v)}
                className="flex-1 text-left min-w-0"
              >
                <span className="block font-medium text-slate-800 hover:text-slate-900 transition-colors">
                  {category.name}
                </span>
                <span className="block text-xs text-slate-400 truncate">
                  {personCategoryLabels(category.personCategories)}
                </span>
              </button>
              <div className="flex items-center gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => { setEditName(category.name); setEditIcon(category.icon); setEditPersonCategories(category.personCategories); setIsEditing(true); }}
                  className="w-9 h-9 rounded-xl text-slate-400 hover:text-primary hover:bg-primary/5"
                  title="Bearbeiten"
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => onDelete(category.id, category.name)}
                  className="w-9 h-9 rounded-xl text-slate-400 hover:text-destructive hover:bg-destructive/5"
                  title="Löschen"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-4 border-t border-slate-100">
                    <div className="pt-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Lightbulb className="w-4 h-4 text-amber-500" />
                        <span className="text-sm font-medium text-slate-600">Aufgaben</span>
                        <span className="text-xs text-slate-400 bg-slate-100 rounded-full px-2 py-0.5">
                          {categorySuggestions.length}
                        </span>
                      </div>

                      {categorySuggestions.length === 0 ? (
                        <div className="py-4 text-center">
                          <p className="text-sm text-slate-400">Keine Aufgaben in dieser Kategorie</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {categorySuggestions.map((suggestion: Suggestion) => (
                            <SuggestionRow
                              key={suggestion.id}
                              suggestion={suggestion}
                              onDelete={(id, title) => setDeleteSuggestionTarget({ id, title })}
                            />
                          ))}
                        </div>
                      )}

                      {isAddingTask ? (
                        <div className="mt-3 px-3 py-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <Input
                            value={newTaskTitle}
                            onChange={e => setNewTaskTitle(e.target.value)}
                            onKeyDown={e => { if (e.key === "Escape") { setIsAddingTask(false); setNewTaskTitle(""); setNewTaskDescription(""); } }}
                            className="rounded-lg bg-white border-slate-200 text-sm font-medium"
                            placeholder="Titel der Aufgabe"
                            autoFocus
                          />
                          <Input
                            value={newTaskDescription}
                            onChange={e => setNewTaskDescription(e.target.value)}
                            onKeyDown={e => { if (e.key === "Escape") { setIsAddingTask(false); setNewTaskTitle(""); setNewTaskDescription(""); } }}
                            className="rounded-lg bg-white border-slate-200 text-sm"
                            placeholder="Beschreibung (optional)"
                          />
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => { setIsAddingTask(false); setNewTaskTitle(""); setNewTaskDescription(""); }}
                              className="rounded-lg h-7 text-xs"
                            >
                              <X className="w-3.5 h-3.5 mr-1" />
                              Abbrechen
                            </Button>
                            <Button
                              size="sm"
                              onClick={handleAddTask}
                              disabled={!newTaskTitle.trim() || createSuggestion.isPending}
                              className="rounded-lg h-7 text-xs bg-primary hover:bg-primary/90 text-white"
                            >
                              <Check className="w-3.5 h-3.5 mr-1" />
                              Hinzufügen
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsAddingTask(true)}
                          className="w-full mt-3 rounded-xl border-dashed border-slate-200 text-slate-500 hover:text-primary hover:border-primary/30 hover:bg-primary/5 h-9"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Neue Aufgabe
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </motion.div>

      <AlertDialog open={!!deleteSuggestionTarget} onOpenChange={open => !open && setDeleteSuggestionTarget(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Aufgabe löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Möchten Sie die Aufgabe <strong>„{deleteSuggestionTarget?.title}"</strong> wirklich löschen?
              Diese Aktion kann nicht rückgängig gemacht werden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSuggestion}
              className="rounded-xl bg-destructive hover:bg-destructive/90 text-white"
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function Settings() {
  const queryClient = useQueryClient();
  const { user, logout } = useAuth();
  const { data: categories = [], isLoading } = useListCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("📋");
  const [newPersonCategories, setNewPersonCategories] = useState<PersonCategoryValue[]>([]);
  const [showNewEmojiPicker, setShowNewEmojiPicker] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await createCategory.mutateAsync({ data: { name: newName.trim(), icon: newIcon, personCategories: newPersonCategories } });
    setNewName("");
    setNewIcon("📋");
    setNewPersonCategories([]);
    setShowNewEmojiPicker(false);
    invalidate();
  };

  const handleEdit = async (id: number, name: string, icon: string, personCategories: PersonCategoryValue[]) => {
    await updateCategory.mutateAsync({ id, data: { name, icon, personCategories } });
    invalidate();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory.mutateAsync({ id: deleteTarget.id });
      invalidate();
    } catch (e: any) {
      const msg = e?.message || "Löschen fehlgeschlagen";
      try {
        const parsed = JSON.parse(e?.body || "{}");
        setErrorMessage(parsed.error || msg);
      } catch {
        setErrorMessage(msg);
      }
    }
    setDeleteTarget(null);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="bg-white border-b border-slate-100 shadow-sm sticky top-0 z-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-4">
          <a
            href="/"
            onClick={e => { e.preventDefault(); window.history.back(); }}
            className="flex items-center justify-center w-10 h-10 rounded-xl hover:bg-slate-100 transition-colors text-slate-600"
          >
            <ArrowLeft className="w-5 h-5" />
          </a>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Einstellungen</h1>
            <p className="text-sm text-slate-500">Kategorien verwalten</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {user && <span className="text-sm text-slate-400 hidden sm:inline">{user.username}</span>}
            <Button
              variant="outline"
              size="sm"
              onClick={logout}
              className="rounded-xl"
            >
              <LogOut className="w-4 h-4 mr-1" />
              Abmelden
            </Button>
          </div>
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <Plus className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-semibold text-slate-800">Neue Kategorie erstellen</h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowNewEmojiPicker(v => !v)}
              className="w-12 h-12 rounded-xl border-2 border-dashed border-primary/30 flex items-center justify-center text-2xl hover:bg-primary/5 transition-colors flex-shrink-0"
              title="Emoji wählen"
            >
              {newIcon}
            </button>
            <Input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") handleCreate(); }}
              placeholder="Name der Kategorie..."
              className="rounded-xl bg-slate-50 border-slate-200 flex-1"
            />
            <Button
              onClick={handleCreate}
              disabled={!newName.trim() || createCategory.isPending}
              className="rounded-xl bg-primary hover:bg-primary/90 text-white h-12 px-5 flex-shrink-0"
            >
              <Plus className="w-4 h-4 mr-1" />
              Hinzufügen
            </Button>
          </div>

          {showNewEmojiPicker && (
            <div className="flex flex-wrap gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
              {EMOJI_OPTIONS.map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => { setNewIcon(emoji); setShowNewEmojiPicker(false); }}
                  className={`text-2xl w-10 h-10 rounded-lg flex items-center justify-center hover:bg-white transition-colors ${newIcon === emoji ? "bg-primary/10 ring-2 ring-primary/30" : ""}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          <TypeMultiSelect value={newPersonCategories} onChange={setNewPersonCategories} />
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center">
              <ChevronRight className="w-5 h-5 text-slate-500" />
            </div>
            <h2 className="text-lg font-semibold text-slate-800">Bestehende Kategorien</h2>
            <span className="ml-auto text-sm text-slate-400">{categories.length} Kategorien</span>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-white rounded-2xl border border-slate-100 animate-pulse" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center">
              <p className="text-slate-400 text-sm">Keine Kategorien vorhanden</p>
            </div>
          ) : (
            <AnimatePresence>
              {categories.map(cat => (
                <CategoryRow
                  key={cat.id}
                  category={cat}
                  onEdit={handleEdit}
                  onDelete={(id, name) => setDeleteTarget({ id, name })}
                />
              ))}
            </AnimatePresence>
          )}
        </section>
      </main>

      <AlertDialog open={!!deleteTarget} onOpenChange={open => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Kategorie löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Möchten Sie die Kategorie <strong>„{deleteTarget?.name}"</strong> wirklich löschen?
              Diese Aktion kann nicht rückgängig gemacht werden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="rounded-xl bg-destructive hover:bg-destructive/90 text-white"
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!errorMessage} onOpenChange={open => !open && setErrorMessage(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Fehler</AlertDialogTitle>
            <AlertDialogDescription>{errorMessage}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setErrorMessage(null)} className="rounded-xl">
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
