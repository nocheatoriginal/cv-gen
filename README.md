# Lebenslauf-Generator (lokal)

Lokaler Lebenslauf-Editor mit Live-Vorschau, 12 Vorlagen und PDF-Export. Nichts wird hochgeladen.

![Editor mit Live-Vorschau](preview.png)

## Starten

```bash
./run.sh      # installiert beim ersten Mal die Abhängigkeiten, öffnet http://localhost:5178
```

Das Terminal bleibt offen, solange die App läuft. **Ctrl+C** beendet den Server.

## Wo liegen meine Lebensläufe?

Jede Variante liegt als JSON-Datei (inkl. Foto) im Ordner `cvs/` und wird beim Start automatisch geladen.
Der Ordner ist per `.gitignore` von git ausgeschlossen, genau wie PDFs und Bilder.

## Funktionen

| Design & Vorlagen | Grunddaten (helles Design) |
| --- | --- |
| ![Design-Tab mit Vorlagen-Auswahl](docs/screenshots/design.png) | ![Grunddaten mit Foto-Platzhalter](docs/screenshots/light-basics.png) |
| **Dateien & Sichtschutz** | **Varianten kombinieren** |
| ![Varianten-Liste mit aktivem Sichtschutz](docs/screenshots/files-privacy.png) | ![DE- und EN-Variante in einem PDF](docs/screenshots/bundle.png) |
| **ATS Harvard mit ATS-Score** | |
| ![Vorlage ATS Harvard und ATS-Score in der Prüfung](docs/screenshots/ats-score.png) | |


- **Schreiben:** Grunddaten inkl. Foto-Upload mit Zuschnitt (ohne Foto erscheint ein Platzhalter, den man entfernen kann), eigene Kontaktfelder (LinkedIn, GitHub, …), Abschnitte hinzufügen, umbenennen, ausblenden, per Drag & Drop sortieren, Haupt- oder Seitenspalte wählen. Für Überschriften gibt es Vorschläge (z. B. „Kenntnisse“, „IT-Kenntnisse“, „Tech-Stack“). Einträge können mehrere Zeiträume haben (z. B. bei Unterbrechungen durch Praxis- oder Auslandssemester). Beschreibungen: `- ` = Aufzählung, `**fett**`, `*kursiv*`, `[Text](url)`.
- **Design:** Vorlagen Seitenleiste, Executive, Modern, Klassisch, Elegant, Kompakt, Zeitstrahl, Zeitstrahl Modern (kompakt, passt gut auf eine Seite), Raster, Minimal, Harvard und ATS Harvard (einspaltig und maschinenlesbar für Bewerbungsportale: echter Text statt Icons und Skalen, Felder in fester Lesereihenfolge, PDF mit TrueType-Schriften ohne Ligaturen). Die Prüfung zeigt dazu einen ATS-Score in Prozent mit den einzelnen Kriterien (Layout, echter Text, PDF-Schriften, Standard-Überschriften, Kontaktdaten, vollständige Einträge, Schlüsselwörter, Profil, Länge) und sagt, was fehlt. Dazu Farben, 13 Schriften, Größen, Abstände, Überschriften-Stil, Skill-Darstellung (Punkte/Balken/Text/Chips), Fotoform und Datumsformat.
- **Sprache:** DE/EN. „Überschriften übersetzen“ setzt alle Standard-Überschriften, jede ist zusätzlich frei editierbar. Über das Titel-Menü legst du per „Als englische Variante duplizieren“ eine zweite Version an.
- **Unterschrift:** Ort, Datum und Unterschrift am Ende. Unterschrift zeichnen (Maus, Trackpad, Stift) oder ein Foto hochladen, das Papier wird automatisch entfernt. Ohne Bild bleibt die Linie zum Unterschreiben auf dem Ausdruck frei.
- **Prüfung:** Hinweise zu fehlenden Daten, Datumsfehlern, Sortierung, Länge und gemischter Sprache.
- **Dateien:** Liste aller Varianten (z. B. DE/EN) zum Öffnen, Duplizieren, Löschen; PDF über den Druckdialog („Als PDF speichern“, ⌘P); JSON-Export/-Import.
- **Varianten kombinieren:** Über den Pfeil neben „PDF herunterladen“ mehrere Varianten (z. B. Deutsch und Englisch) auswählen, mit Pfeiltasten sortieren und als ein PDF speichern. Jede Variante beginnt auf einer neuen Seite.
- **Sichtschutz** (Augen-Icon oder ⌃⇧H): macht alle persönlichen Daten in der Oberfläche unkenntlich. Der PDF-Export ist davon nicht betroffen.
- Rückgängig/Wiederholen (⌘Z / ⌘⇧Z), Hell/Dunkel, Zoom.

## Screenshots neu erstellen

Die Bilder in `docs/screenshots/` zeigen nur das Beispielprofil. Damit dabei keine eigenen Daten zu sehen sind, startest du eine zweite Instanz mit leerem Ordner:

```bash
CV_DIR=/tmp/cv-demo npx vite --port 5190
```
