---
title: Spielregeln für Kaskade
description: Regeln, Punkteformel, Schwerkraft und Tipps für Kaskade.
---

## Spielziel

Entferne zusammenhängende Farbgruppen vom Spielfeld, um möglichst viele Punkte zu sammeln. Räume alle Steine ab, um den **+1.000-Punkte-Bonus** zu erhalten!

## Regeln & Steuerung

1. **Gruppe auswählen (1. Klick/Tipp):** Klicke oder tippe auf einen Stein, der waagerecht oder senkrecht mit mindestens einem gleichfarbigen Stein verbunden ist. Die gesamte Gruppe wird hervorgehoben und zeigt die möglichen Punkte an.
2. **Gruppe entfernen (2. Klick/Tipp):** Klicke oder tippe erneut auf die markierte Gruppe, um alle Steine darin zu entfernen. Ein Tipp auf eine andere gültige Gruppe wechselt die Auswahl; einzelne isolierte Steine können nicht gewählt werden.
3. **Schwerkraft & Spaltenverschiebung:** Nach dem Entfernen fallen Steine oberhalb der Lücken gerade nach unten. Wird eine ganze Spalte leer, rücken alle Spalten rechts davon nach links nach.
4. **Rundenende:** Sobald keine Gruppen aus 2 oder mehr gleichen Steinen mehr existieren, endet die Runde und verbleibende Einzelsteine werden markiert.

## Punkteformel

Große Gruppen bringen überproportional viele Punkte:

- **Gruppenpunkte:** `(Steine - 2)²`
  - 2 Steine = `0 Punkte`
  - 3 Steine = `1 Punkt`
  - 5 Steine = `9 Punkte`
  - 10 Steine = `64 Punkte` (Mega-Zug!)
  - 20 Steine = `324 Punkte`
- **Perfekt-Bonus:** `+1.000 Punkte`, wenn 0 Steine übrig bleiben.

## Schwierigkeitsstufen

- **Anfänger:** 25 Steine, 3 Farben (schneller Einstieg)
- **Leicht:** 50 Steine, 3 Farben (entspannte Ketten)
- **Normal:** 150 Steine, 3 Farben (klassisches 3-Farben-Feld)
- **Schwer:** 150 Steine, 4 Farben (klassische Balance)
- **Experte:** 300 Steine, 4 Farben (großes Marathon-Feld)
- **Meister:** 150 Steine, 5 Farben (taktisches 5-Farben-Feld)
- **Chaos:** 300 Steine, 5 Farben (ultimatives 5-Farben-Marathon-Feld)
- **Ultra:** 300 Steine, 6 Farben & 6 Formen (Sechs-Formen-Großmeisterfeld)

## Optionale Modifikatoren

Aktiviere optionale Modifikatoren in den Einstellungen, bevor du ein neues Feld startest:

- **Steinblocker:** Unzerstörbare Felsblöcke, die nicht entfernt werden können, Regale für fallende Steine bilden und Spaltenverschiebungen trennen. Sie verhindern keinen Perfekt-Clear.
- **Eissteine:** Eingefrorene Farbsteine. Räume eine waagerecht oder senkrecht angrenzende Gruppe ab, um sie aufzutauen.
- **Prisma-Joker:** Seltene Regenbogensteine, die beliebige angrenzende Farbgruppen überbrücken und riesige `(n - 2)²`-Kettenzüge ermöglichen.

## Tastaturkürzel

- **Pfeiltasten:** Fokus im Spielfeld bewegen
- **Enter / Leertaste:** Gruppe wählen und beim zweiten Druck entfernen
- **Escape:** Auswahl aufheben
- **Strg/Cmd + Z:** Zug rückgängig machen
- **Strg/Cmd + Umschalt + Z:** Zug wiederholen
- **P:** Pause / Fortsetzen
