# Décisions

## Mission 01 · 30 décembre 2026

- Valider les axes par niveau et autoriser une jonction uniquement si ses murs référencent un même sommet à leur extrémité. Utiliser un prédicat robuste pour distinguer croisement et colinéarité.
- Préserver les identifiants lors des transactions, valider le lot avant de retourner le nouveau document et n’arrondir les coordonnées qu’à la frontière de saisie.

## Mission 00 · 30 décembre 2026

- Utiliser Node.js 24 LTS et verrouiller la version de pnpm. La commande `pnpm.cmd` sur PowerShell conserve la politique d’exécution existante.
- Garder le nom de session et l’état des panneaux dans React. Le modèle versionné et les packages du domaine seront introduits avec leurs premières opérations.
- Lier les serveurs de développement et de test à l’interface de boucle locale. Playwright utilise le mode Vite `e2e`, un cache distinct et le port 4173 pour fonctionner pendant que l’éditeur est ouvert sur le port 5173.
