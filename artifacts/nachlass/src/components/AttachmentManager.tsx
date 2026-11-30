import React, { useCallback, useState } from "react";
import {
  ItemAttachment,
  useListItemAttachments,
  useCreateItemAttachment,
  useDeleteItemAttachment,
  getListItemAttachmentsQueryKey,
} from "@workspace/api-client-react";
import { useUpload } from "@workspace/object-storage-web";
import { useQueryClient } from "@tanstack/react-query";
import { Upload, X, FileText, Image, File, Loader2 } from "lucide-react";

export function getFileIcon(contentType: string) {
  if (contentType.startsWith("image/")) return <Image className="w-4 h-4 text-blue-500" />;
  if (contentType === "application/pdf") return <FileText className="w-4 h-4 text-red-500" />;
  return <File className="w-4 h-4 text-slate-500" />;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface AttachmentManagerProps {
  itemId: number;
}

export function AttachmentManager({ itemId }: AttachmentManagerProps) {
  const queryClient = useQueryClient();
  const { data: attachments = [] } = useListItemAttachments(itemId);
  const createAttachmentMutation = useCreateItemAttachment();
  const deleteAttachment = useDeleteItemAttachment();
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const pendingFileRef = React.useRef<File | null>(null);

  const invalidateAttachments = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: getListItemAttachmentsQueryKey(itemId) });
  }, [queryClient, itemId]);

  const { uploadFile, isUploading } = useUpload({
    onSuccess: async (response) => {
      const file = pendingFileRef.current;
      try {
        await createAttachmentMutation.mutateAsync({
          id: itemId,
          data: {
            filename: file?.name || "file",
            objectPath: response.objectPath,
            contentType: file?.type || "application/octet-stream",
            size: file?.size || 0,
          },
        });
        invalidateAttachments();
        setUploadError(null);
      } catch {
        setUploadError("Anhang konnte nicht gespeichert werden.");
      } finally {
        pendingFileRef.current = null;
        const fileInput = document.getElementById(`file-upload-${itemId}`) as HTMLInputElement;
        if (fileInput) fileInput.value = "";
      }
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

  const handleDelete = async (attachmentId: number) => {
    setIsDeleting(attachmentId);
    try {
      await deleteAttachment.mutateAsync({ id: itemId, attachmentId });
      invalidateAttachments();
    } catch {
      setUploadError("Anhang konnte nicht gelöscht werden.");
    } finally {
      setIsDeleting(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-foreground">Anhänge</label>
        <label
          htmlFor={`file-upload-${itemId}`}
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
          id={`file-upload-${itemId}`}
          type="file"
          className="hidden"
          onChange={handleFileChange}
          disabled={isUploading}
        />
      </div>

      {attachments.length > 0 && (
        <div className="space-y-2">
          {attachments.map((att: ItemAttachment) => (
            <div
              key={att.id}
              className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100 group"
            >
              {getFileIcon(att.contentType)}
              <div className="flex-1 min-w-0">
                <a
                  href={`/api/storage${att.objectPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-slate-700 hover:text-primary truncate block transition-colors"
                >
                  {att.filename}
                </a>
                <span className="text-xs text-slate-400">{formatFileSize(att.size)}</span>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(att.id)}
                disabled={isDeleting === att.id}
                className="p-1.5 text-slate-400 hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
              >
                {isDeleting === att.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <X className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {uploadError && (
        <p className="text-xs text-red-500 font-medium">{uploadError}</p>
      )}

      {attachments.length === 0 && !isUploading && !uploadError && (
        <p className="text-xs text-slate-400 italic">Noch keine Anhänge vorhanden.</p>
      )}
    </div>
  );
}
