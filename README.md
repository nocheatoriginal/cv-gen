# Lebenslauf-Generator (lokal)

Lokaler Lebenslauf-Editor mit Live-Vorschau, 6 Vorlagen und PDF-Export. Nichts wird hochgeladen.

## Starten

```bash
./run.sh      # installiert beim ersten Mal die Abhängigkeiten, öffnet http://localhost:5178
```

Das Terminal bleibt offen, solange die App läuft. **Ctrl+C** beendet den Server.

## Wo liegen meine Lebensläufe?

Jede Variante liegt als JSON-Datei (inkl. Foto) im Ordner `lebenslaeufe/` und wird beim Start automatisch geladen.
Der Ordner ist per `.gitignore` von git ausgeschlossen, genau wie PDFs und Bilder.

## Funktionen

- **Schreiben:** Grunddaten inkl. Foto-Upload mit Zuschnitt, eigene Kontaktfelder (LinkedIn, GitHub, …), Abschnitte hinzufügen, umbenennen, ausblenden, per Drag & Drop sortieren, Haupt- oder Seitenspalte wählen. Beschreibungen: `- ` = Aufzählung, `**fett**`, `*kursiv*`, `[Text](url)`.
- **Design:** Vorlagen Seitenleiste, Modern, Klassisch, Elegant, Kompakt, Zeitstrahl. Dazu Farben, 13 Schriften, Größen, Abstände, Überschriften-Stil, Skill-Darstellung (Punkte/Balken/Text/Chips), Fotoform und Datumsformat.
- **Sprache:** DE/EN. „Überschriften übersetzen“ setzt alle Standard-Überschriften, jede ist zusätzlich frei editierbar. Über das Titel-Menü legst du per „Als englische Variante duplizieren“ eine zweite Version an.
- **Prüfung:** Hinweise zu fehlenden Daten, Datumsfehlern, Sortierung, Länge und gemischter Sprache.
- **Dateien:** Liste aller Varianten (z. B. DE/EN) zum Öffnen, Duplizieren, Löschen; PDF über den Druckdialog („Als PDF speichern“, ⌘P); JSON-Export/-Import.
- **Sichtschutz** (Augen-Icon oder ⌃⇧H): macht alle persönlichen Daten in der Oberfläche unkenntlich. Der PDF-Export ist davon nicht betroffen.
- Rückgängig/Wiederholen (⌘Z / ⌘⇧Z), Hell/Dunkel, Zoom.
