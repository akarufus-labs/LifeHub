import React, { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Item,
  ItemStatus,
  useListCategories,
  useListPersons,
  createItemAttachment,
} from "@workspace/api-client-react";
import { useUpload } from "@workspace/object-storage-web";
import { useAppMutations } from "@/hooks/use-app-mutations";
import { Upload, X, Loader2 } from "lucide-react";
import { AttachmentManager, getFileIcon, formatFileSize } from "./AttachmentManager";

const createFormSchema = (requirePerson: boolean) =>
  z.object({
    title: z.string().min(1, "Titel ist erforderlich"),
    categoryId: z.coerce.number().min(1, "Kategorie ist erforderlich"),
    personId: requirePerson
      ? z.coerce.number().min(1, "Person ist erforderlich")
      : z.coerce.number().optional(),
    status: z.enum([ItemStatus.todo, ItemStatus.in_progress, ItemStatus.done]),
    notes: z.string().optional().nullable(),
    referenceNumber: z.string().optional().nullable(),
    contactName: z.string().optional().nullable(),
    contactPhone: z.string().optional().nullable(),
    dueDate: z.string().optional().nullable(),
  });

type FormInput = z.input<ReturnType<typeof createFormSchema>>;
type FormValues = z.output<ReturnType<typeof createFormSchema>>;

interface ItemFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  personId?: number;
  defaultCategoryId?: number;
  item?: Item | null;
  defaultTitle?: string;
  defaultNotes?: string;
}

interface PendingAttachment {
  id: string;
  filename: string;
  objectPath: string;
  contentType: string;
  size: number;
}

function PendingAttachmentSection({
  pendingAttachments,
  onAdd,
  onRemove,
}: {
  pendingAttachments: PendingAttachment[];
  onAdd: (att: PendingAttachment) => void;
  onRemove: (id: string) => void;
}) {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const pendingFileRef = React.useRef<File | null>(null);

  const { uploadFile, isUploading } = useUpload({
    onSuccess: (response) => {
      const file = pendingFileRef.current;
      onAdd({
        id: crypto.randomUUID(),
        filename: file?.name || "file",
        objectPath: response.objectPath,
        contentType: file?.type || "application/octet-stream",
        size: file?.size || 0,
      });
      setUploadError(null);
      pendingFileRef.current = null;
      const fileInput = document.getElementById("file-upload-new") as HTMLInputElement;
      if (fileInput) fileInput.value = "";
    },
    onError: () => {
      setUploadError("Datei konnte nicht hochgeladen werden.");
      pendingFileRef.current = null;
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadError(null);
      pendingFileRef.current = file;
      await uploadFile(file);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-foreground">Anhänge</label>
        <label
          htmlFor="file-upload-new"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors
            ${isUploading
              ? "bg-slate-100 text-slate-400 cursor-wait"
              : "bg-primary/10 text-primary hover:bg-primary/20"
            }`}
        >
          {isUploading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Hochladen...
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5" />
              Datei hochladen
            </>
          )}
        </label>
        <input
          id="file-upload-new"
          type="file"
          className="hidden"
          onChange={handleFileChange}
          disabled={isUploading}
        />
      </div>

      {pendingAttachments.length > 0 && (
        <div className="space-y-2">
          {pendingAttachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100 group"
            >
              {getFileIcon(att.contentType)}
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-slate-700 truncate block">
                  {att.filename}
                </span>
                <span className="text-xs text-slate-400">{formatFileSize(att.size)}</span>
              </div>
              <button
                type="button"
                onClick={() => onRemove(att.id)}
                className="p-1.5 text-slate-400 hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {uploadError && (
        <p className="text-xs text-red-500 font-medium">{uploadError}</p>
      )}

      {pendingAttachments.length === 0 && !isUploading && !uploadError && (
        <p className="text-xs text-slate-400 italic">Noch keine Anhänge vorhanden.</p>
      )}
    </div>
  );
}

export function ItemFormModal({ open, onOpenChange, personId, defaultCategoryId, item, defaultTitle, defaultNotes }: ItemFormModalProps) {
  const { data: categories = [] } = useListCategories();
  const { data: persons = [] } = useListPersons();
  const { createItem, updateItem, isCreating, isUpdating } = useAppMutations();
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);

  const needsPersonSelector = !personId && !item;
  const formSchema = createFormSchema(needsPersonSelector);

  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      categoryId: 0,
      personId: personId || 0,
      status: ItemStatus.todo,
      notes: "",
      referenceNumber: "",
      contactName: "",
      contactPhone: "",
      dueDate: "",
    },
  });

  useEffect(() => {
    if (item && open) {
      form.reset({
        title: item.title,
        categoryId: item.categoryId,
        personId: item.personId,
        status: item.status,
        notes: item.notes || "",
        referenceNumber: item.referenceNumber || "",
        contactName: item.contactName || "",
        contactPhone: item.contactPhone || "",
        dueDate: item.dueDate ? item.dueDate.split('T')[0] : "",
      });
    } else if (!item && open) {
      form.reset({
        title: defaultTitle || "",
        categoryId: defaultCategoryId || (categories.length > 0 ? categories[0].id : 0),
        personId: personId || (persons.length > 0 ? persons[0].id : 0),
        status: ItemStatus.todo,
        notes: defaultNotes || "",
        referenceNumber: "",
        contactName: "",
        contactPhone: "",
        dueDate: "",
      });
      setPendingAttachments([]);
    }
  }, [item, open, form, categories, persons, personId, defaultCategoryId, defaultTitle, defaultNotes]);

  const onSubmit = async (values: FormValues) => {
    try {
      if (item) {
        await updateItem({
          id: item.id,
          data: {
            title: values.title,
            categoryId: values.categoryId,
            status: values.status,
            notes: values.notes,
            referenceNumber: values.referenceNumber,
            contactName: values.contactName,
            contactPhone: values.contactPhone,
            dueDate: values.dueDate || null,
          }
        });
      } else {
        const resolvedPersonId = personId || values.personId!;
        const createdItem = await createItem({
          data: {
            personId: resolvedPersonId,
            categoryId: values.categoryId,
            title: values.title,
            status: values.status,
            notes: values.notes,
            referenceNumber: values.referenceNumber,
            contactName: values.contactName,
            contactPhone: values.contactPhone,
            dueDate: values.dueDate || null,
          }
        });

        if (pendingAttachments.length > 0 && createdItem?.id) {
          await Promise.all(
            pendingAttachments.map((att) =>
              createItemAttachment(createdItem.id, {
                filename: att.filename,
                objectPath: att.objectPath,
                contentType: att.contentType,
                size: att.size,
              })
            )
          );
          setPendingAttachments([]);
        }
      }
      onOpenChange(false);
    } catch (e) {
      console.error(e);
    }
  };

  const isPending = isCreating || isUpdating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] bg-white rounded-2xl border-none shadow-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display text-primary">
            {item ? "Aufgabe bearbeiten" : "Neue Aufgabe hinzufügen"}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Tragen Sie hier alle relevanten Informationen ein.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 py-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground font-semibold">Titel der Aufgabe</FormLabel>
                  <FormControl>
                    <Input placeholder="z.B. KFZ-Versicherung kündigen" className="rounded-xl bg-slate-50 border-slate-200 focus-visible:ring-primary/20" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {needsPersonSelector && (
              <FormField
                control={form.control}
                name="personId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-semibold">Person</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value?.toString()}
                      value={field.value?.toString()}
                    >
                      <FormControl>
                        <SelectTrigger className="rounded-xl bg-slate-50 border-slate-200">
                          <SelectValue placeholder="Person wählen" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {persons.map((person) => (
                          <SelectItem key={person.id} value={person.id.toString()}>
                            {person.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-semibold">Kategorie</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value?.toString()}
                      value={field.value?.toString()}
                    >
                      <FormControl>
                        <SelectTrigger className="rounded-xl bg-slate-50 border-slate-200">
                          <SelectValue placeholder="Kategorie wählen" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id.toString()}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-semibold">Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="rounded-xl bg-slate-50 border-slate-200">
                          <SelectValue placeholder="Status wählen" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={ItemStatus.todo}>Offen</SelectItem>
                        <SelectItem value={ItemStatus.in_progress}>In Bearbeitung</SelectItem>
                        <SelectItem value={ItemStatus.done}>Erledigt</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="dueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-semibold">Fälligkeitsdatum</FormLabel>
                    <FormControl>
                      <Input type="date" className="rounded-xl bg-slate-50 border-slate-200" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="referenceNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-semibold">Vertrags-/Referenznr.</FormLabel>
                    <FormControl>
                      <Input placeholder="z.B. 123456789" className="rounded-xl bg-slate-50 border-slate-200" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="contactName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-semibold">Ansprechpartner</FormLabel>
                    <FormControl>
                      <Input placeholder="Name" className="rounded-xl bg-slate-50 border-slate-200" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contactPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-semibold">Telefonnummer</FormLabel>
                    <FormControl>
                      <Input placeholder="Tel" className="rounded-xl bg-slate-50 border-slate-200" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground font-semibold">Notizen</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Wichtige Hinweise, nächste Schritte..." 
                      className="resize-none rounded-xl bg-slate-50 border-slate-200 h-24" 
                      {...field} 
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="border-t border-slate-100 pt-4">
              {item ? (
                <AttachmentManager itemId={item.id} />
              ) : (
                <PendingAttachmentSection
                  pendingAttachments={pendingAttachments}
                  onAdd={(att) => setPendingAttachments((prev) => [...prev, att])}
                  onRemove={(id) => setPendingAttachments((prev) => prev.filter((a) => a.id !== id))}
                />
              )}
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="rounded-xl">
                Abbrechen
              </Button>
              <Button type="submit" disabled={isPending} className="rounded-xl bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20">
                {isPending ? "Speichern..." : "Speichern"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
