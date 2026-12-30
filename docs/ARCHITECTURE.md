# Architecture

## Mission 00

Le workspace pnpm héberge `apps/web`. React gère la session d’interface, Vite sert et assemble l’application, Tailwind fournit les utilitaires et Lucide les icônes. Les panneaux et le nom de session vivent dans React. Le quadrillage CSS est visuel.

## Mission 01

`@kukan/geometry` expose les calculs purs et les conversions entre repères. `@kukan/core` dépend de la géométrie et porte le document Zod, les règles de cohérence et les commandes atomiques. Le rectangle synthétique est accessible par `@kukan/core/fixtures`. Les packages privés exportent leurs sources TypeScript et sont vérifiés en mode strict par le script racine.

## Mission 02

`apps/web` détient le document et la sélection. `@kukan/editor-2d` reçoit le niveau actif, projette ses murs dans React Konva et retourne les modifications validées par `applyCommands`. Une arête confirmée forme une transaction, un rectangle en regroupe quatre. Les segments provisoires, la caméra, le quadrillage et la capture vivent dans l’éditeur.

## Mission 03

`@kukan/core` borne l’historique à 100 transactions et conserve des versions validées du document. `apps/web` exécute les commandes du canvas et de l’inspecteur dans ce même historique. La caméra, la sélection et les brouillons de saisie restent des états d’interface. Le glisser partage une position provisoire avec le rendu, puis demande une transaction au relâchement.

## Frontières à préserver

- Un document canonique versionné et sérialisable alimente vues et exports. Les préférences, la sélection, la caméra et les objets de rendu vivent hors document.
- Le domaine et la géométrie restent indépendants de React. Les commandes transactionnelles retournent un document validé, et le rendu est dérivé.
- La vue 2D et la vue 3D consomment les mêmes données. La 3D est chargée à la demande. Le stockage IndexedDB arrive avec la mission 05. L’API et les workers distants restent facultatifs.
