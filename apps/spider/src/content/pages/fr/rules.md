---
title: Règles du Spider Solitaire
description: Découvrez les règles, les modes de couleurs, la validation des suites et les raccourcis clavier du Spider Solitaire.
---

## Objectif

Éliminez les **104 cartes** en formant **huit suites descendantes complètes de même couleur** du **Roi à l'As** (R, D, V, 10, 9, 8, 7, 6, 5, 4, 3, 2, A). Dès qu'une suite unicolore complète est formée dans une colonne, elle est automatiquement rangée dans les emplacements supérieurs.

## Mise en place

- **Tableau (10 colonnes) :** 54 cartes sont distribuées sur dix colonnes — les colonnes 1 à 4 reçoivent 6 cartes (5 face cachée, 1 face visible) et les colonnes 5 à 10 reçoivent 5 cartes (4 face cachée, 1 face visible).
- **Pioche (50 cartes) :** Cinq rangées de 10 cartes face cachée attendent en haut à droite.

## Règles et déplacements

1. **Empilement (toutes couleurs) :** Toute carte visible peut être posée sur une carte de **rang immédiatement supérieur**, quelle que soit sa couleur (ex. `7♥` sur `8♠`).
2. **Déplacement de suites (même couleur uniquement) :** Vous ne pouvez déplacer un groupe de cartes ensemble que s'il forme une **suite descendante de même couleur** (ex. `9♠–8♠–7♠`). Les cartes bloquées par une couleur différente ne peuvent pas être déplacées tant que les cartes dessous ne sont pas retirées.
3. **Colonnes vides :** N'importe quelle carte visible ou suite unicolore valide peut occuper une colonne vide.
4. **Distribuer une rangée :** Activez la **Pioche** (ou appuyez sur `D`) pour distribuer une carte visible sur chacune des dix colonnes. Selon la règle classique (*Colonnes pleines pour distribuer*), aucune colonne ne doit être vide.
5. **Validation automatique :** Une suite unicolore complète de **Roi à As** (13 cartes) est retirée automatiquement et retourne la carte face cachée située dessous.

## Niveaux de difficulté

- **1 Couleur (`easy`) :** 104 cartes de Pique — toutes les suites descendantes sont de même couleur.
- **2 Couleurs (`medium`) :** 104 cartes en Pique et Cœur.
- **4 Couleurs — Gagnable (`hard`) :** Les quatre couleurs avec des donnes évaluées et jouables.
- **4 Couleurs — Classique (`expert`) :** Les quatre couleurs en mélange purement aléatoire.

## Commandes et raccourcis

- **Clic / Toucher ou Glisser :** Glissez les cartes directement, sélectionnez puis choisissez la colonne cible, ou activez **Toucher pour déplacer** dans les paramètres. Un double-clic envoie la suite vers sa meilleure colonne légale.
- **Clavier :** `Flèches` pour naviguer, `Entrée`/`Espace` pour sélectionner ou poser, `Échap` pour annuler la sélection, `1`–`9` et `0` pour aller aux colonnes 1–10, `D` pour distribuer, `H` pour un indice, `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` pour Annuler/Rétablir et `P` pour Pause.
