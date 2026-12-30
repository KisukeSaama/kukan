# Contribuer à KŪKAN

Lis [AGENTS.md](AGENTS.md) et le [contrat commun](KUKAN-CODEX.md) avant de travailler. Vérifie l’état de Git, les tests et [la dernière mission](docs/STATUS.md).

Formate avec `pnpm format` et exécute `pnpm check`. Ajoute les parcours Playwright concernés avec `pnpm test:e2e` et compare les captures si l’interface change. Sur PowerShell avec une politique restrictive, utilise `pnpm.cmd`.

Actualise le statut de la mission et documente les décisions qui auront des conséquences sur les missions suivantes. Préserve le verrouillage des dépendances.
