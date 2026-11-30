import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateItem, 
  useUpdateItem, 
  useDeleteItem, 
  getListItemsQueryKey 
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useAppMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const invalidateItems = () => {
    queryClient.invalidateQueries({ queryKey: [getListItemsQueryKey()[0]] });
  };

  const createMutation = useCreateItem({
    mutation: {
      onSuccess: () => {
        invalidateItems();
        toast({
          title: "Aufgabe hinzugefügt",
          description: "Die Aufgabe wurde erfolgreich erstellt.",
        });
      },
      onError: () => {
        toast({
          title: "Fehler",
          description: "Aufgabe konnte nicht erstellt werden.",
          variant: "destructive",
        });
      }
    }
  });

  const updateMutation = useUpdateItem({
    mutation: {
      onSuccess: () => {
        invalidateItems();
        toast({
          title: "Aufgabe aktualisiert",
          description: "Die Änderungen wurden gespeichert.",
        });
      },
      onError: () => {
        toast({
          title: "Fehler",
          description: "Aufgabe konnte nicht aktualisiert werden.",
          variant: "destructive",
        });
      }
    }
  });

  const deleteMutation = useDeleteItem({
    mutation: {
      onSuccess: () => {
        invalidateItems();
        toast({
          title: "Aufgabe gelöscht",
          description: "Die Aufgabe wurde dauerhaft entfernt.",
        });
      },
      onError: () => {
        toast({
          title: "Fehler",
          description: "Aufgabe konnte nicht gelöscht werden.",
          variant: "destructive",
        });
      }
    }
  });

  return {
    createItem: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateItem: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteItem: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
