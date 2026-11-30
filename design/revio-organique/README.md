# Revio — Design organique

Maquettes du deuxième canevas Claude Design : emploi du temps, social, notes et focus,
dans le style « organique » (galets, formes souples, lignes ondulées) avec la palette
violet / magenta / blanc et les polices Space Grotesk + Inter.

Canevas en ligne (source de vérité) : https://claude.ai/artifact/FgDhKr3gVjQRFovtGQvHQU

Les fichiers `.dc.html` sont les sources exportées du canevas, à utiliser comme
**référence visuelle** pour l'intégration (voir `../revio-adn/PROMPT_CLAUDE_CODE_REVIO.md`).
Toutes les données affichées (notes, cours, amis, dates) sont **fictives**.

## Contenu

### Emploi du temps
- `Artboard-f5xd.dc.html` — Web · Emploi du temps de la semaine (nom conservé : les autres pages y renvoient)
- `Mobile-Jour.dc.html` — Mobile · Ma journée
- `Mobile-Mois.dc.html` — Mobile · Vue du mois
- `schedule-spec.md` — spécifications détaillées de ces 3 écrans

### Social et notes (mobile)
- `Social.dc.html`
- `Notes-01-MesNotes.dc.html` — accueil de la catégorie « Notes » (nouvel onglet de la bande)
- `Notes-02-Matieres.dc.html`, `Notes-03-Priorites.dc.html`, `Notes-04-Importer.dc.html`,
  `Notes-05-Ajouter.dc.html`, `Notes-06-Examens.dc.html`, `Notes-07-Simulateur.dc.html`,
  `Notes-08-Scenarios.dc.html`, `Notes-09-Temps.dc.html`

### Social et notes (ordinateur)
- `Web-Social.dc.html`
- `Web-Notes.dc.html` — Mes notes + matières + priorités + examens
- `Web-Simulateur.dc.html` — simulateur + scénarios
- `Web-Temps.dc.html` — répartir mon temps
- `Web-Importer.dc.html` — importer un relevé + ajouter une matière

### Focus (mobile)
- `Focus-01-Minuteur.dc.html` — minuteur galet (minuteur fonctionnel)
- `Focus-02-Cairn.dc.html` — le cairn du jour
- `Focus-03-Salle.dc.html` — salle d'étude en direct
- `Focus-04-Binome.dc.html` — focus à deux
- `Focus-05-Ambiance.dc.html` — ambiance sonore
- `Focus-06-Preparer.dc.html` — préparer ma session
- `Focus-07-Bilan.dc.html` — bilan de session
- `captures/` — captures PNG des 7 écrans Focus (390 × 844, @2x)

### Canevas
- `canvas.json` — position des écrans sur le canevas et pages (« Agenda, social & notes », « Focus »)

## Points à connaître pour l'intégration

- **Simulateur de moyenne** : la moyenne générale y est une moyenne simple des matières. C'est une
  convention Revio, pas une règle officielle : l'afficher comme telle (voir `CLAUDE.md`).
- **Écrans interactifs dans les maquettes** : minuteur (Focus 1), choix du son (Focus 5),
  préparation de session (Focus 6), simulateur et boutons −/+ de répartition du temps.
  Dans l'app, toute UI non branchée doit porter `<NotImplemented />` ou `<MockBadge />`.
- **Licences** : uniquement des composants gratuits autorisés en usage commercial
  (shadcn/ui, Magic UI, Animate UI, Motion Primitives, Lucide…). Détail dans
  `../revio-adn/Licences.dc.html` et `../revio-adn/PROMPT_CLAUDE_CODE_REVIO.md`.
