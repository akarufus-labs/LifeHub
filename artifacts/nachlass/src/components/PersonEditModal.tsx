import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreatePerson, useUpdatePerson, useDeletePerson, useListPersons } from "@workspace/api-client-react";
import { User, Film, Home, Car, Trash2, AlertTriangle } from "lucide-react";

export const PERSON_CATEGORY_OPTIONS = [
  { value: "person", label: "Person", icon: User },
  { value: "media", label: "Medien", icon: Film },
  { value: "house", label: "Haus", icon: Home },
  { value: "vehicle", label: "Fahrzeug", icon: Car },
] as const;

export type PersonCategoryValue = "person" | "media" | "house" | "vehicle";

interface PersonEditModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  person?: { id: number; name: string; category: string };
  onSuccess?: (personId: number) => void;
  onDeleted?: () => void;
}

export function PersonEditModal({ open, onOpenChange, person, onSuccess, onDeleted }: PersonEditModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<PersonCategoryValue>("person");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const { refetch: refetchPersons } = useListPersons();
  const createPerson = useCreatePerson();
  const updatePerson = useUpdatePerson();
  const deletePerson = useDeletePerson();

  const isEditing = !!person;

  useEffect(() => {
    if (open) {
      setName(person?.name ?? "");
      setCategory((person?.category as PersonCategoryValue) ?? "person");
      setConfirmingDelete(false);
    }
  }, [open, person]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (isEditing) {
      updatePerson.mutate(
        { id: person.id, data: { name: name.trim(), category } },
        {
          onSuccess: async () => {
            await refetchPersons();
            onOpenChange(false);
            onSuccess?.(person.id);
          },
        }
      );
    } else {
      createPerson.mutate(
        { data: { name: name.trim(), category } },
        {
          onSuccess: async (created) => {
            await refetchPersons();
            onOpenChange(false);
            onSuccess?.(created.id);
          },
        }
      );
    }
  };

  const handleDelete = () => {
    if (!person) return;
    deletePerson.mutate(
      { id: person.id },
      {
        onSuccess: async () => {
          await refetchPersons();
          onOpenChange(false);
          onDeleted?.();
        },
      }
    );
  };

  const isPending = createPerson.isPending || updatePerson.isPending;
  const isDeleting = deletePerson.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) setConfirmingDelete(false); onOpenChange(o); }}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {isEditing ? "Eintrag bearbeiten" : "Neuen Eintrag erstellen"}
          </DialogTitle>
        </DialogHeader>

        {confirmingDelete ? (
          <div className="space-y-4 pt-2">
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-xl">
              <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-800 mb-1">Eintrag wirklich löschen?</p>
                <p className="text-sm text-red-700">
                  „{person?.name}" und alle zugehörigen Aufgaben werden dauerhaft gelöscht. Dies kann nicht rückgängig gemacht werden.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-xl"
                disabled={isDeleting}
              >
                Abbrechen
              </Button>
              <Button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="rounded-xl bg-red-600 hover:bg-red-700 text-white"
              >
                {isDeleting ? "Löschen..." : "Endgültig löschen"}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 pt-2">
            <div className="space-y-2">
              <Label htmlFor="person-name">Titel / Name</Label>
              <Input
                id="person-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="z. B. Mutter, Wohnung Berlin, VW Golf ..."
                className="rounded-xl"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="person-category">Kategorie</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as PersonCategoryValue)}>
                <SelectTrigger id="person-category" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PERSON_CATEGORY_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <SelectItem key={opt.value} value={opt.value}>
                        <span className="flex items-center gap-2">
                          <Icon className="w-4 h-4" />
                          {opt.label}
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="pt-2 flex-col sm:flex-row gap-2">
              {isEditing && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmingDelete(true)}
                  className="rounded-xl border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 sm:mr-auto"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Löschen
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-xl"
              >
                Abbrechen
              </Button>
              <Button
                type="submit"
                disabled={isPending || !name.trim()}
                className="rounded-xl bg-primary hover:bg-primary/90 text-white"
              >
                {isPending ? "Speichern..." : isEditing ? "Speichern" : "Erstellen"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
