import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import { 
  Calendar, 
  ChevronDown, 
  ChevronUp, 
  Hash, 
  Phone, 
  User, 
  Edit2, 
  Trash2,
  CheckCircle2,
  Clock,
  Circle,
  Paperclip
} from "lucide-react";
import { Item, ItemStatus, useListItemAttachments } from "@workspace/api-client-react";
import { IconMapper } from "./IconMapper";
import { useAppMutations } from "@/hooks/use-app-mutations";
import { ItemFormModal } from "./ItemFormModal";
import { AttachmentsModal } from "./AttachmentsModal";

interface ItemCardProps {
  item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAttachmentsOpen, setIsAttachmentsOpen] = useState(false);
  const { deleteItem, updateItem } = useAppMutations();
  const { data: attachments = [] } = useListItemAttachments(item.id);

  const getStatusConfig = (status: ItemStatus) => {
    switch (status) {
      case ItemStatus.done:
        return { label: "Erledigt", classes: "status-done", icon: <CheckCircle2 className="w-4 h-4 mr-1.5" /> };
      case ItemStatus.in_progress:
        return { label: "In Bearbeitung", classes: "status-in_progress", icon: <Clock className="w-4 h-4 mr-1.5" /> };
      default:
        return { label: "Offen", classes: "status-todo", icon: <Circle className="w-4 h-4 mr-1.5" /> };
    }
  };

  const statusConfig = getStatusConfig(item.status);

  const toggleStatus = async (e: React.MouseEvent) => {
    e.stopPropagation();
    let nextStatus: ItemStatus = ItemStatus.todo;
    if (item.status === ItemStatus.todo) nextStatus = ItemStatus.in_progress;
    else if (item.status === ItemStatus.in_progress) nextStatus = ItemStatus.done;
    
    await updateItem({
      id: item.id,
      data: { status: nextStatus }
    });
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Möchten Sie diese Aufgabe wirklich löschen?")) {
      await deleteItem({ id: item.id });
    }
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditOpen(true);
  };

  const handleOpenAttachments = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsAttachmentsOpen(true);
  };

  return (
    <>
      <motion.div 
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 group cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl flex-shrink-0 ${item.status === ItemStatus.done ? 'bg-emerald-50 text-emerald-600' : 'bg-primary/10 text-primary'}`}>
            <IconMapper name={item.categoryIcon} className="w-5 h-5" />
          </div>

          <h4 className={`font-semibold text-base truncate flex-1 min-w-0 ${item.status === ItemStatus.done ? 'text-slate-500 line-through decoration-slate-300' : 'text-slate-800'}`}>
            {item.title}
          </h4>

          <button
            onClick={handleOpenAttachments}
            title={attachments.length > 0 ? "Anhänge ansehen" : "Anhang hochladen"}
            className={`flex items-center flex-shrink-0 rounded-lg px-1.5 py-1 transition-colors ${
              attachments.length > 0
                ? "text-slate-500 hover:text-primary hover:bg-primary/10"
                : "text-slate-300 hover:text-slate-400 hover:bg-slate-100"
            }`}
          >
            <Paperclip className="w-3.5 h-3.5 mr-0.5" />
            {attachments.length > 0 && (
              <span className="text-xs">{attachments.length}</span>
            )}
          </button>

          <button 
            onClick={toggleStatus}
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border hover:opacity-80 transition-opacity flex-shrink-0 ${statusConfig.classes}`}
          >
            {statusConfig.icon}
            {statusConfig.label}
          </button>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={handleEdit} className="p-1.5 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors">
              <Edit2 className="w-4 h-4" />
            </button>
            <button onClick={handleDelete} className="p-1.5 text-slate-400 hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="text-slate-300 flex-shrink-0">
            {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </div>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-4 mt-4 border-t border-slate-100 pl-12">
                {(item.dueDate || item.referenceNumber) && (
                  <div className="flex items-center text-sm text-slate-500 gap-4 mb-4">
                    {item.dueDate && (
                      <span className={`flex items-center ${new Date(item.dueDate) < new Date() && item.status !== ItemStatus.done ? 'text-red-500 font-medium' : ''}`}>
                        <Calendar className="w-4 h-4 mr-1.5" />
                        {format(parseISO(item.dueDate), 'dd. MMM yyyy', { locale: de })}
                      </span>
                    )}
                    {item.referenceNumber && (
                      <span className="flex items-center">
                        <Hash className="w-4 h-4 mr-1.5" />
                        {item.referenceNumber}
                      </span>
                    )}
                  </div>
                )}

                {item.notes && (
                  <div className="mb-4">
                    <p className="text-sm font-medium text-slate-700 mb-1">Notizen</p>
                    <p className="text-sm text-slate-600 whitespace-pre-wrap bg-slate-50 p-3 rounded-xl">
                      {item.notes}
                    </p>
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6">
                  {(item.contactName || item.contactPhone) && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-slate-700">Kontakt</p>
                      {item.contactName && (
                        <div className="flex items-center text-sm text-slate-600">
                          <User className="w-4 h-4 mr-2 text-slate-400" />
                          {item.contactName}
                        </div>
                      )}
                      {item.contactPhone && (
                        <div className="flex items-center text-sm text-slate-600">
                          <Phone className="w-4 h-4 mr-2 text-slate-400" />
                          <a href={`tel:${item.contactPhone}`} className="hover:text-primary transition-colors">
                            {item.contactPhone}
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                
                {!item.notes && !item.contactName && !item.contactPhone && !item.referenceNumber && !item.dueDate && (
                  <p className="text-sm text-slate-400 italic">Keine weiteren Details hinterlegt.</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <ItemFormModal
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        personId={item.personId}
        item={item}
      />

      <AttachmentsModal
        open={isAttachmentsOpen}
        onOpenChange={setIsAttachmentsOpen}
        itemId={item.id}
        itemTitle={item.title}
      />
    </>
  );
}
