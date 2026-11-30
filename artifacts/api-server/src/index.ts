import { createApp } from "./app";
import { db, categoriesTable, suggestionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const DEFAULT_CATEGORIES = [
  { name: "Fahrzeug & KFZ", icon: "🚗" },
  { name: "Bankkonten", icon: "🏦" },
  { name: "Steuern", icon: "🏛️" },
  { name: "Rente & Pension", icon: "💼" },
  { name: "Wohnung & Haus", icon: "🏠" },
  { name: "Energie", icon: "⚡" },
  { name: "Abfall & Müll", icon: "🗑️" },
  { name: "Telefon & Handy", icon: "📱" },
  { name: "Internet", icon: "📶" },
  { name: "Versicherungen", icon: "🛡️" },
  { name: "Behörden & Ämter", icon: "🏢" },
  { name: "Sterbefall & Bestattung", icon: "🕯️" },
  { name: "Sonstiges", icon: "📋" },
];

const DEFAULT_SUGGESTIONS: Array<{
  categoryName: string;
  title: string;
  description: string;
}> = [
  { categoryName: "Fahrzeug & KFZ", title: "Kfz-Zulassung abmelden", description: "Fahrzeug beim Straßenverkehrsamt abmelden" },
  { categoryName: "Fahrzeug & KFZ", title: "Kfz-Haftpflicht kündigen", description: "Versicherungsgesellschaft kontaktieren und Kündigung einreichen" },
  { categoryName: "Fahrzeug & KFZ", title: "Kaskoversicherung kündigen", description: "Falls vorhanden – Vollkasko oder Teilkasko kündigen" },
  { categoryName: "Fahrzeug & KFZ", title: "Kfz-Steuer – Finanzamt informieren", description: "Finanzamt über Todesfall informieren, Steuer ggf. rückfordern" },

  { categoryName: "Bankkonten", title: "Girokonto – Bank informieren", description: "Sterbeurkunde vorlegen, Kontozugang regeln" },
  { categoryName: "Bankkonten", title: "Sparkonto / Tagesgeldkonto klären", description: "Guthaben ermitteln und übertragen lassen" },
  { categoryName: "Bankkonten", title: "Daueraufträge prüfen und kündigen", description: "Offene Daueraufträge identifizieren und abbrechen" },
  { categoryName: "Bankkonten", title: "Lastschriften prüfen", description: "Laufende Abbuchungen identifizieren und stoppen" },
  { categoryName: "Bankkonten", title: "Gemeinschaftskonten klären", description: "Gemeinschaftskonten ggf. auf einen Inhaber umschreiben" },
  { categoryName: "Bankkonten", title: "Depot / Wertpapiere klären", description: "Wertpapierdepot auf Erben übertragen" },

  { categoryName: "Steuern", title: "Steuer-ID notieren", description: "Persönliche Steueridentifikationsnummer sichern" },
  { categoryName: "Steuern", title: "Letzte Steuererklärung einreichen", description: "Steuererklärung für das Todesjahr einreichen" },
  { categoryName: "Steuern", title: "Erbschaftssteuererklärung", description: "Erbschaftsteuer beim Finanzamt anmelden (Frist 3 Monate)" },
  { categoryName: "Steuern", title: "Finanzamt über Todesfall informieren", description: "Sterbeurkunde ans zuständige Finanzamt schicken" },

  { categoryName: "Rente & Pension", title: "Deutsche Rentenversicherung informieren", description: "Rentennummer notieren, DRV über Todesfall informieren" },
  { categoryName: "Rente & Pension", title: "Rentennummer sichern", description: "Rentenversicherungsnummer für alle Schriftwechsel notieren" },
  { categoryName: "Rente & Pension", title: "Witwen-/Witwerrente beantragen", description: "Hinterbliebenenrente beim DRV beantragen" },
  { categoryName: "Rente & Pension", title: "Betriebsrente klären", description: "Frühere Arbeitgeber auf Betriebsrente prüfen" },

  { categoryName: "Wohnung & Haus", title: "Mietvertrag kündigen", description: "Kündigung fristgerecht beim Vermieter einreichen" },
  { categoryName: "Wohnung & Haus", title: "Eigenheim im Grundbuch umschreiben", description: "Erbschaft im Grundbuch eintragen lassen" },
  { categoryName: "Wohnung & Haus", title: "Hausverwaltung informieren", description: "Hausverwaltung über Todesfall in Kenntnis setzen" },
  { categoryName: "Wohnung & Haus", title: "Wohngebäudeversicherung klären", description: "Versicherung auf Erben umschreiben oder kündigen" },
  { categoryName: "Wohnung & Haus", title: "Hausratversicherung kündigen", description: "Hausratversicherung nach Auflösung des Haushalts kündigen" },

  { categoryName: "Energie", title: "Stromvertrag kündigen / übertragen", description: "Energieversorger über Todesfall informieren" },
  { categoryName: "Energie", title: "Gasvertrag kündigen / übertragen", description: "Gasanbieter kontaktieren, Vertrag klären" },
  { categoryName: "Energie", title: "Wärmevertrag klären", description: "Fernwärme- oder Heizöl-Vertrag kündigen oder umschreiben" },

  { categoryName: "Abfall & Müll", title: "Abfallgebühren ummelden oder kündigen", description: "Kommunalen Abfallbetrieb über Todesfall informieren" },

  { categoryName: "Telefon & Handy", title: "Mobilfunkvertrag kündigen", description: "Netzanbieter kontaktieren, Kündigung einreichen" },
  { categoryName: "Telefon & Handy", title: "Festnetzvertrag kündigen", description: "Telekommunikationsanbieter informieren" },
  { categoryName: "Telefon & Handy", title: "SIM-Karte / Rufnummer klären", description: "Verbleib der Rufnummer regeln oder kündigen" },

  { categoryName: "Internet", title: "Internetvertrag kündigen", description: "Provider (z.B. Telekom, Vodafone, o2) informieren" },
  { categoryName: "Internet", title: "Streaming-Dienste kündigen", description: "Netflix, Amazon Prime, Spotify etc. kündigen" },

  { categoryName: "Versicherungen", title: "Lebensversicherung melden", description: "Begünstigte melden Todesfall bei der Versicherung" },
  { categoryName: "Versicherungen", title: "Unfallversicherung kündigen", description: "Unfallversicherung über Todesfall informieren" },
  { categoryName: "Versicherungen", title: "Krankenkasse abmelden", description: "Kranken- und Pflegekasse über Todesfall informieren" },
  { categoryName: "Versicherungen", title: "Pflegeversicherung klären", description: "Pflegekasse informieren, Leistungen abrechnen" },
  { categoryName: "Versicherungen", title: "Private Krankenversicherung kündigen", description: "PKV über Todesfall informieren, Beitragsrückerstattung prüfen" },
  { categoryName: "Versicherungen", title: "Haftpflichtversicherung kündigen", description: "Private Haftpflicht kündigen" },

  { categoryName: "Behörden & Ämter", title: "Personalausweis / Reisepass abgeben", description: "Ausweisdokumente bei der Gemeinde abgeben" },
  { categoryName: "Behörden & Ämter", title: "Führerschein abgeben", description: "Führerschein beim Straßenverkehrsamt abgeben" },
  { categoryName: "Behörden & Ämter", title: "Nachlassgericht kontaktieren", description: "Erbschein beantragen falls benötigt" },
  { categoryName: "Behörden & Ämter", title: "Testament eröffnen lassen", description: "Notartermin für Testamentseröffnung vereinbaren" },
  { categoryName: "Behörden & Ämter", title: "Wohnsitz abmelden", description: "Gemeindeamt über Todesfall informieren, Abmeldung veranlassen" },
  { categoryName: "Behörden & Ämter", title: "Sterbeurkunden besorgen", description: "Mehrere beglaubigte Kopien der Sterbeurkunde beim Standesamt bestellen" },

  { categoryName: "Sterbefall & Bestattung", title: "Totenschein sichern", description: "Totenschein vom Arzt ausstellen lassen und sicher aufbewahren" },
  { categoryName: "Sterbefall & Bestattung", title: "Standesamt – Sterbefall anzeigen", description: "Sterbefall innerhalb der gesetzlichen Frist beim Standesamt anzeigen" },
  { categoryName: "Sterbefall & Bestattung", title: "Sterbeurkunden beantragen", description: "Mehrere beglaubigte Sterbeurkunden beim Standesamt beantragen" },
  { categoryName: "Sterbefall & Bestattung", title: "Bestattungsunternehmen beauftragen", description: "Bestattungsinstitut auswählen und mit der Durchführung beauftragen" },
  { categoryName: "Sterbefall & Bestattung", title: "Bestattungsart klären", description: "Erd-, Feuer-, See- oder Baumbestattung gemäß Wunsch des Verstorbenen festlegen" },
  { categoryName: "Sterbefall & Bestattung", title: "Grabstätte wählen", description: "Friedhof und Grabstelle auswählen und reservieren" },
  { categoryName: "Sterbefall & Bestattung", title: "Trauerfeier organisieren", description: "Ablauf, Ort und Redner für die Trauerfeier planen" },
  { categoryName: "Sterbefall & Bestattung", title: "Todesanzeige aufgeben", description: "Traueranzeige in Zeitung und/oder online veröffentlichen" },

  { categoryName: "Sonstiges", title: "Post nachsenden", description: "Nachsendeauftrag bei der Post einrichten" },
  { categoryName: "Sonstiges", title: "Zeitungsabonnements kündigen", description: "Verlage über Todesfall informieren" },
  { categoryName: "Sonstiges", title: "Mitgliedschaften kündigen", description: "Vereine, Verbände, Clubs informieren" },
  { categoryName: "Sonstiges", title: "Online-Konten / E-Mail klären", description: "E-Mail-Konten, Social Media und Online-Dienste schließen" },
  { categoryName: "Sonstiges", title: "SCHUFA-Eintrag prüfen", description: "Auskunft über offene Schulden einholen" },
  { categoryName: "Sonstiges", title: "Bestattungskosten abrechnen", description: "Bestattungsrechnung prüfen und aus Nachlass begleichen" },
];

async function ensureDefaultCategories() {
  for (const cat of DEFAULT_CATEGORIES) {
    const existing = await db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.name, cat.name));
    if (existing.length === 0) {
      await db.insert(categoriesTable).values(cat);
      console.log(`Seeded category: ${cat.name}`);
    }
  }
}

async function ensureDefaultSuggestions() {
  const existingCount = await db.select().from(suggestionsTable);
  if (existingCount.length > 0) return;

  const categories = await db.select().from(categoriesTable);
  const categoryMap = new Map(categories.map(c => [c.name, c.id]));

  for (const s of DEFAULT_SUGGESTIONS) {
    const categoryId = categoryMap.get(s.categoryName);
    if (!categoryId) {
      console.warn(`Skipping suggestion "${s.title}": category "${s.categoryName}" not found`);
      continue;
    }
    await db.insert(suggestionsTable).values({
      categoryId,
      title: s.title,
      description: s.description,
    });
  }
  console.log(`Seeded ${DEFAULT_SUGGESTIONS.length} suggestions`);
}

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function main() {
  await ensureDefaultCategories();
  await ensureDefaultSuggestions();
  const app = await createApp();
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
