import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  useListPersons, 
  useListItems, 
  getListItemsQueryKey,
  ItemStatus 
} from "@workspace/api-client-react";
import { ItemCard } from "@/components/ItemCard";
import { ItemFormModal } from "@/components/ItemFormModal";
import { SuggestionsPanel } from "@/components/SuggestionsPanel";
import { PersonEditModal, PERSON_CATEGORY_OPTIONS } from "@/components/PersonEditModal";
import { Button } from "@/components/ui/button";
import { Plus, Sparkles, AlertCircle, Settings, Pencil } from "lucide-react";
import { useLocation } from "wouter";
import { Progress } from "@/components/ui/progress";
import { IconMapper } from "@/components/IconMapper";

function getCategoryIcon(category: string) {
  const opt = PERSON_CATEGORY_OPTIONS.find(o => o.value === category);
  return opt ? opt.icon : PERSON_CATEGORY_OPTIONS[0].icon;
}

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { data: persons = [], isLoading: personsLoading } = useListPersons();
  const [selectedPersonId, setSelectedPersonId] = useState<number | null>(null);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const [isNewPersonModalOpen, setIsNewPersonModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<{ id: number; name: string; category: string } | null>(null);

  // Auto-select first person if not set
  React.useEffect(() => {
    if (persons.length > 0 && !selectedPersonId) {
      setSelectedPersonId(persons[0].id);
    }
  }, [persons, selectedPersonId]);

  const listItemsParams = selectedPersonId ? { personId: selectedPersonId } : undefined;
  const { data: items = [], isLoading: itemsLoading } = useListItems(
    listItemsParams,
    { query: { queryKey: getListItemsQueryKey(listItemsParams), enabled: !!selectedPersonId } }
  );

  const selectedPerson = persons.find(p => p.id === selectedPersonId);

  // Compute progress
  const { progress, doneCount, totalCount } = useMemo(() => {
    if (!items.length) return { progress: 0, doneCount: 0, totalCount: 0 };
    const done = items.filter(i => i.status === ItemStatus.done).length;
    return {
      progress: Math.round((done / items.length) * 100),
      doneCount: done,
      totalCount: items.length
    };
  }, [items]);

  // Filter & Group items
  const groupedItems = useMemo(() => {
    const filtered = items.filter(item => filterStatus === "all" || item.status === filterStatus);
    
    const groups = filtered.reduce((acc, item) => {
      const cat = item.categoryName;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {} as Record<string, typeof items>);

    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
  }, [items, filterStatus]);

  if (personsLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-slate-500 font-medium">Lade Nachlass Manager...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Hero Header */}
      <div className="relative w-full h-64 sm:h-72 overflow-hidden bg-stone-100">
        <img 
          src={`${import.meta.env.BASE_URL}images/gentle-hero.png`} 
          alt="Peaceful garden with white and lavender flowers in soft morning light" 
          className="absolute inset-0 w-full h-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-background/95" />
        <div className="absolute inset-0 p-6 sm:p-10 flex flex-col justify-end max-w-5xl mx-auto">
          <h1 className="text-4xl sm:text-5xl font-display font-semibold text-slate-800 drop-shadow-sm mb-2">
            Nachlass Manager
          </h1>
          <p className="text-slate-600 max-w-2xl text-lg">
            Eine sanfte Hilfe, um in einer schwierigen Zeit den Überblick zu behalten.
          </p>
        </div>
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <button
            onClick={() => navigate("/settings")}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors text-slate-700 text-sm font-medium"
            title="Einstellungen"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Einstellungen</span>
          </button>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 -mt-8 relative z-10">
        
        {/* Person / Item Navigation */}
        <div className="glass-panel rounded-2xl p-2 flex items-center space-x-1 sm:space-x-2 overflow-x-auto hide-scrollbar mb-8">
          {persons.map(person => {
            const CategoryIcon = getCategoryIcon(person.category);
            const isSelected = selectedPersonId === person.id;
            return (
              <div key={person.id} className="relative flex-1 min-w-[110px] sm:min-w-[130px] group">
                <button
                  onClick={() => setSelectedPersonId(person.id)}
                  className={`w-full px-3 py-3 rounded-xl font-medium text-sm transition-all duration-300 flex items-center justify-center gap-2 whitespace-nowrap
                    ${isSelected
                      ? 'bg-primary text-white shadow-md shadow-primary/20' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                  <CategoryIcon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{person.name}</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingPerson({ id: person.id, name: person.name, category: person.category });
                  }}
                  className={`absolute top-1 right-1 p-1 rounded-lg transition-all duration-200 z-10
                    ${isSelected
                      ? 'text-white/70 hover:text-white hover:bg-white/20 opacity-100'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200 opacity-0 group-hover:opacity-100'
                    }`}
                  title="Eintrag bearbeiten"
                  aria-label={`${person.name} bearbeiten`}
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
            );
          })}

          {/* New Item Button */}
          <button
            onClick={() => setIsNewPersonModalOpen(true)}
            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-3 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors whitespace-nowrap border-2 border-dashed border-slate-200 hover:border-slate-300"
            title="Neuen Eintrag erstellen"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Neu</span>
          </button>
        </div>

        {persons.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-50 mb-4">
              <Plus className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-xl font-display font-semibold text-slate-800 mb-2">Noch keine Einträge</h3>
            <p className="text-slate-500 max-w-md mx-auto mb-6">
              Erstellen Sie Ihren ersten Eintrag, um loszulegen.
            </p>
            <Button
              onClick={() => setIsNewPersonModalOpen(true)}
              className="rounded-xl bg-primary hover:bg-primary/90 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Neuen Eintrag erstellen
            </Button>
          </div>
        ) : selectedPerson && (
          <div className="space-y-8">
            
            {/* Action Bar & Progress */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <div className="flex-1 w-full max-w-md">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-sm font-semibold text-slate-700">Fortschritt ({selectedPerson.name})</span>
                  <span className="text-sm font-medium text-primary">{progress}%</span>
                </div>
                <Progress value={progress} className="h-3 bg-slate-100" />
                <p className="text-xs text-slate-500 mt-2">
                  {doneCount} von {totalCount} Aufgaben erledigt
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button 
                  onClick={() => setIsSuggestionsOpen(true)}
                  variant="outline"
                  className="rounded-xl border-primary/20 text-primary hover:bg-primary/5 h-11 px-5"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Vorschläge ansehen
                </Button>
                <Button 
                  onClick={() => setIsItemModalOpen(true)}
                  className="rounded-xl bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20 h-11 px-5"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Neue Aufgabe
                </Button>
              </div>
            </div>

            {/* Filters */}
            <div className="flex space-x-2 overflow-x-auto pb-2 hide-scrollbar">
              {[
                { id: 'all', label: 'Alle Aufgaben' },
                { id: ItemStatus.todo, label: 'Offen' },
                { id: ItemStatus.in_progress, label: 'In Bearbeitung' },
                { id: ItemStatus.done, label: 'Erledigt' }
              ].map(filter => (
                <button
                  key={filter.id}
                  onClick={() => setFilterStatus(filter.id)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap
                    ${filterStatus === filter.id
                      ? 'bg-slate-800 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {/* Content List */}
            {itemsLoading ? (
              <div className="space-y-4">
                {[1,2,3].map(i => (
                  <div key={i} className="bg-white rounded-2xl p-6 h-28 animate-pulse border border-slate-100" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-50 mb-4">
                  <AlertCircle className="w-8 h-8 text-slate-300" />
                </div>
                <h3 className="text-xl font-display font-semibold text-slate-800 mb-2">Keine Aufgaben vorhanden</h3>
                <p className="text-slate-500 max-w-md mx-auto mb-6">
                  Für {selectedPerson.name} sind noch keine Aufgaben eingetragen. Nutzen Sie unsere Vorschläge oder fügen Sie selbst eine Aufgabe hinzu.
                </p>
                <Button 
                  onClick={() => setIsSuggestionsOpen(true)}
                  className="rounded-xl bg-primary hover:bg-primary/90 text-white"
                >
                  Vorschläge ansehen
                </Button>
              </div>
            ) : groupedItems.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-slate-500">Keine Aufgaben entsprechen dem gewählten Filter.</p>
              </div>
            ) : (
              <div className="space-y-10">
                <AnimatePresence>
                  {groupedItems.map(([categoryName, catItems]) => (
                    <motion.div 
                      key={categoryName}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center space-x-3 mb-4">
                        <div className="p-2 rounded-lg bg-white border border-slate-100 shadow-sm text-slate-600">
                          <IconMapper name={catItems[0].categoryIcon} className="w-5 h-5" />
                        </div>
                        <h2 className="text-xl font-display font-semibold text-slate-800">
                          {categoryName}
                        </h2>
                        <span className="bg-slate-100 text-slate-500 text-xs py-1 px-2.5 rounded-full font-medium">
                          {catItems.length}
                        </span>
                      </div>
                      
                      <div className="grid gap-4">
                        <AnimatePresence>
                          {catItems.map(item => (
                            <ItemCard key={item.id} item={item} />
                          ))}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Task Modals */}
      {selectedPersonId && (
        <>
          <ItemFormModal 
            open={isItemModalOpen} 
            onOpenChange={setIsItemModalOpen} 
            personId={selectedPersonId} 
          />
          <SuggestionsPanel 
            open={isSuggestionsOpen} 
            onOpenChange={setIsSuggestionsOpen} 
            personId={selectedPersonId} 
          />
        </>
      )}

      {/* New Person Modal */}
      <PersonEditModal
        open={isNewPersonModalOpen}
        onOpenChange={setIsNewPersonModalOpen}
        onSuccess={(id) => setSelectedPersonId(id)}
      />

      {/* Edit Person Modal */}
      <PersonEditModal
        open={!!editingPerson}
        onOpenChange={(open) => { if (!open) setEditingPerson(null); }}
        person={editingPerson ?? undefined}
        onDeleted={() => {
          setEditingPerson(null);
          setSelectedPersonId(null);
        }}
      />
    </div>
  );
}
