# Prototype : un nouvel Accueil (mobile d'abord)

Page : `/design-system/accueil` (publique, non indexée, `MockBadge`). Chiffres inventés (`mock.ts`) : **rien dans la base, rien dans l'Accueil réel**.
Code : `src/app/design-system/accueil/` (`variants.tsx`, `start-button.tsx`, `mock.ts`). Captures : `docs/captures/accueil-prototype/`
(`<variante>-<largeur>-<thème>.png`, 375 et 390 px clair et sombre, 1440 px clair).
Les cartes et « Démarrer » sont de **vrais liens** (`/notes/simulateur`, `/notes`, `/focus`) : il n'y a aucun faux bouton. Hors connexion, ils renvoient à la page de connexion.

## Ce que les trois variantes ont en commun

- **Quatre petits carrés** (niveau, série, séances, amis), très petits : quatre sur une ligne à 375 px (le détail, ex. « 340 / 500 XP », n'est lu qu'à voix haute).
- **« Quelle note viser ? », « Mes notes » et le mode Focus** sont de grosses cartes colorées (dégradé violet-magenta, lilas, rose / Violet profond).
- **« Démarrer »** : un gros bouton rond Violet profond, un disque lime avec le « play », un anneau qui pulse doucement et un appui qui l'enfonce. L'anneau s'arrête avec `prefers-reduced-motion`
  et le réglage « Réduire les animations ».

## Les variantes

|                       | Idée                                                                                       | À retenir                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| **A · Bento**         | Salut, quatre petits carrés, puis viser, notes, et une carte Focus rose avec « Démarrer »  | Tout est visible dans l'ordre, rien ne cache rien ; le plus proche de l'Accueil actuel             |
| **B · Focus d'abord** | Grand panneau Violet profond avec « Démarrer » blanc au centre, carrés en bande qui glisse | Met le Focus en avant au maximum ; les carrés sont à moitié cachés sur téléphone (il faut glisser) |
| **C · Ma journée**    | Trois étapes numérotées (1 viser, 2 réviser, 3 noter), carrés, « Démarrer » collé en bas   | Guide la personne pas à pas ; le « Démarrer » collé peut gêner le menu du bas                      |

## Vérifié

- Axe (WCAG 2.2 AA) : 0 violation à 375, 390 et 1440 px, clair et sombre, 0 débordement de la page. La bande qui glisse de B est une région focusable (clavier).
- Test e2e `e2e/home-prototype.spec.ts` : page ouverte, `Données d'exemple`, trois variantes, liens vers les vraies pages, pas de défilement latéral.

## Recommandation (honnête)

**A, avec le panneau Violet profond de B pour la carte Focus** : on garde l'ordre lisible d'A (carrés tout petits en haut, puis les trois grosses cartes) et on donne au Focus
la présence de B. Je déconseille le « Démarrer » collé en bas (C) tant qu'il n'est pas essayé avec le vrai menu du bas.

Ce qui est faisable : tout est fait avec les composants et les couleurs du site, sans nouvelle bibliothèque ni dépense ; les données (niveau, série, séances, amis, moyenne, prochain contrôle) existent déjà dans l'Accueil actuel.

Ce que je ne sais pas / ce qui n'est pas vérifié :

- **« Démarrer » ouvre la page Focus** (où l'on choisit matière et durée), il ne lance pas une séance en un appui. Lancer directement une séance serait un autre choix (durée par défaut ? matière ?) : à décider.
- Les états vides (aucune matière, aucune séance, aucun ami, aucun contrôle) ne sont pas dessinés dans le prototype.
- Pas essayé sur un vrai téléphone ; le menu du bas réel n'est pas dans la page de prototype.
- L'anneau qui pulse n'a été vérifié qu'à l'œil et par la règle CSS, pas avec un test automatique du mouvement réduit.
- Accueil = module partagé : aucune modification de l'Accueil réel dans cette PR.
