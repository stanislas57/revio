# Revio — Design (5 écrans mobiles + interface web)

Canevas en ligne : https://claude.ai/artifact/2tC1RGEtKM9XjjxcxLBskQ
La suite (emploi du temps, social, notes, focus en style organique) est dans `../revio-organique/`.

## Contenu
- `Fusion-01-Accueil.dc.html` — Accueil mobile (390 × 844)
- `Fusion-02-Fil.dc.html` — Fil social mobile
- `Fusion-03-Focus.dc.html` — Focus à deux mobile
- `Fusion-04-Progression.dc.html` — Progression mobile
- `Fusion-05-Fiches.dc.html` — Fiches mobile
- `Web-01-Accueil.dc.html` — Accueil web desktop (responsive)
- `_runtime/` — scripts qui permettent d'afficher les pages (non versionnés dans ce dépôt)

### Explorations et design system
- `Fusion-00-Systeme.dc.html` — design system unifié (palette, typo, formes, mouvement)
- `Main.dc.html` — fondations « Carnet électrique »
- `Licences.dc.html` — licences et mentions obligatoires des bibliothèques de composants
- `Idees-01-Identite.dc.html` à `Idees-05-Interaction.dc.html` — 15 idées applicables
- `Live-00-Palette.dc.html` à `Live-03-Binome.dc.html` — palette violet & magenta, idées 16 à 22
- `canvas.json` — disposition du canevas
- `PROMPT_CLAUDE_CODE_REVIO.md` — prompt pour intégrer le design dans le code

## Voir les écrans
Dans ce dossier, lance un petit serveur local, par exemple :

    python3 -m http.server

puis ouvre http://localhost:8000/Web-01-Accueil.dc.html (ou un autre fichier).
Ouvrir directement le fichier en double-cliquant peut ne pas fonctionner : certains navigateurs bloquent alors ses scripts.
Les liens du menu et du dock passent d'un écran à l'autre.

## Pour l'intégration dans le code
Place ce dossier dans `design/revio-adn/` à la racine du projet, puis utilise le prompt `PROMPT_CLAUDE_CODE_REVIO.md`.
Le design system complet (`Fusion-00-Systeme`) et les licences restent disponibles dans le canevas.
