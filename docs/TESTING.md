# Contrôles

| Commande         | Contrôle                                                  |
| ---------------- | --------------------------------------------------------- |
| `pnpm typecheck` | TypeScript strict, application et outils de test          |
| `pnpm lint`      | ESLint sur le dépôt                                       |
| `pnpm format`    | Mise en forme avec Prettier, guide et verrouillage exclus |
| `pnpm test`      | Tests unitaires Vitest                                    |
| `pnpm build`     | Assemblage de production Vite                             |
| `pnpm check`     | Typage, lint, tests unitaires et build                    |
| `pnpm test:e2e`  | Parcours Chromium à 1280 × 720 et 1920 × 1080             |

Installe Chromium avec `pnpm exec playwright install chromium`. Playwright démarre Vite sur le port 4173 et conserve les captures dans `test-results/`. Utilise `pnpm.cmd` si PowerShell bloque le script pnpm.

Les parcours vérifient l’ouverture, le renommage, l’absence d’erreur et d’avertissement dans la console du navigateur, le focus clavier et la place récupérée lorsque les panneaux se replient.

Lance `pnpm test packages` pour les tests du document, des commandes et de la géométrie. Le test nommé « Rectangle de référence » vérifie les quatre sommets, les quatre murs, les dimensions sur axes et la conversion en mètres.

`pnpm test packages/editor-2d` compare les axes et sommets produits par les deux outils, et vérifie le zoom et la capture. `pnpm test:e2e drawing` rejoue le tracé et les interactions à chaque résolution.

`pnpm test history measurements` couvre les modifications de dimensions, l’historique borné et la saisie décimale. `pnpm test:e2e editing` vérifie les déplacements partagés, les refus, la suppression, l’annulation, le rétablissement et la saisie au clavier aux deux résolutions.
