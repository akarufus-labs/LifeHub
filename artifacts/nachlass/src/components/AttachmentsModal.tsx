import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { AttachmentManager } from "./AttachmentManager";

interface AttachmentsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemId: number;
  itemTitle: string;
}

export function AttachmentsModal({ open, onOpenChange, itemId, itemTitle }: AttachmentsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px] bg-white rounded-2xl border-none shadow-xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-display text-primary">Anhänge</DialogTitle>
          <DialogDescription className="text-muted-foreground truncate">
            {itemTitle}
          </DialogDescription>
        </DialogHeader>

        <AttachmentManager itemId={itemId} />
      </DialogContent>
    </Dialog>
  );
}
