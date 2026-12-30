# KŪKAN | Guide de développement avec Codex

Un plan coté, une maquette visitable et des meubles aux dimensions vérifiables. Chaque étape livre un résultat que tu peux contrôler dans le navigateur ou par un test.

## Démarrage sur Windows

Si le dépôt existe déjà, ouvre sa racine dans Codex et conserve son contenu. Pour un projet neuf, depuis le dossier parent dans PowerShell avec Git installé, exécute ces commandes.

~~~powershell
New-Item -ItemType Directory -Path kukan
Set-Location kukan
git init
~~~

Place ce fichier à la racine du dépôt sous son nom exact KUKAN-CODEX.md. Ouvre ce dossier dans Codex. Prévois Node.js LTS et pnpm pour exécuter le projet sur ton PC. La mission 00 vérifie les prérequis.

**Premier message à envoyer**

~~~text
Lis KUKAN-CODEX.md à la racine. Applique le contrat commun et exécute uniquement la mission 00. Travaille directement dans le dépôt, vérifie le résultat et donne-moi la commande pour ouvrir l’application. Arrête-toi avant la mission 01.
~~~

**Messages suivants**

Copie le bloc de la mission souhaitée. Tu peux aussi garder le même message et remplacer 00 par le numéro voulu. Une mission peut prendre plusieurs sessions. Ne saute pas une mission partielle dont dépend la suivante. Les numéros indiquent l’ordre de travail, les versions regroupent plusieurs missions. Les blocs R, B, A et L en fin de guide sont réutilisables.

| Ordre | Cible | Résultat à essayer |
|---|---|---|
| 00–05 | 0.1 | Dessiner, modifier, visiter en orbite, fermer et rouvrir |
| 06–08 | 0.2 | Reprendre un plan existant, percer les murs et réexporter |
| 09–11 | 0.3 | Aménager, décorer et marcher dans le logement |
| 12–13 | 0.4 | Sauvegarder sur le serveur et déléguer des calculs |
| 14–15 | 0.5 | Détecter les murs et les cotes avec validation |
| 16–17 | 0.6 | Retrouver un produit, le placer et comparer les budgets |
| 18–19 | 0.7 | Simuler la lumière et produire un rendu haute qualité |
| 20–22 | 0.8 expérimentale | Aligner des photos et reconstruire une pièce éditable |
| 23–24 | Après validation | Étendre les échanges, le partage et préparer une livraison |

À chaque fin de version, lance A dans une nouvelle conversation sur le même dépôt. Après validation, utilise L si tu veux préparer une livraison. Pour reprendre après interruption, utilise R. Si un comportement te paraît incorrect, utilise B.

## Contrat commun à toutes les missions

Ce fichier est un cahier de développement. Seule la mission demandée est active. Lis les instructions applicables du dépôt, inspecte Git, les fichiers concernés, les tests et docs/STATUS.md s’il existe. Préserve les travaux en cours. Si une partie existe, contrôle-la et complète les manques. Ne réinitialise jamais un dépôt existant. Ne lance ni publication, ni push, ni déploiement distant, ni dépense. N’envoie aucun plan, photo, secret ou fichier privé à un tiers. Utilise des exemples synthétiques ou autorisés.

Travaille dans le dépôt. Annonce brièvement l’objectif, implémente, lance les contrôles, corrige les échecs et vérifie à nouveau. Si une dépendance est bloquée, poursuis ce qui reste indépendant. N’invente aucun résultat. Chaque fois qu’une mission modifie l’interface, teste le parcours dans un navigateur si disponible, inspecte les captures et la console. Distingue clairement testé, échoué et non exécuté. N’affiche aucun contrôle factice.

Code en anglais, interface et documentation en français. TypeScript strict. Modules testables, dépendances maintenues et compatibles, installées au moment utile. Conserve le fichier de verrouillage. Préfère des tests sur les données métier aux seuls instantanés visuels. Utilise des noms accessibles pour les actions et préserve le focus clavier. Charge la 3D à la demande. Mesure les ralentissements avant d’ajouter des optimisations.

### Architecture à préserver

- Un modèle métier versionné et sérialisable pour toutes les vues et tous les exports. Aucun objet graphique, DOM ou caméra interactive dans le document métier. Sépare les préférences et la sélection. Géométrie pure, commandes transactionnelles, rendu dérivé.
- Sommets partagés par identifiant stable. Mur orienté entre deux sommets, épaisseur centrée sur son axe, hauteur, matériaux gauche et droit. Définir les côtés dans le repère du plan. En cas d’inversion, conserver le côté physique des finitions et des ouvertures. Chaque élément appartient à un niveau. Distinguer contours calculés et métadonnées des pièces.
- Millimètres entiers persistés, calculs intermédiaires précis, arrondi uniquement aux frontières documentées. Plan X vers la droite, Y vers le bas. Three.js en mètres, X et Z dans le plan, Y vertical. Zoom, défilement et pixels indépendants des mesures. Tolérances géométriques distinctes du rayon de capture à l’écran.
- Dimensions mesurées, indiquées, déduites ou par défaut toujours distinguables. Une correction utilisateur ne doit pas être écrasée par une détection ultérieure. Aucun mur déclaré porteur par simple analyse d’image.
- Éditeur local utilisable sans compte, sans GPU serveur et sans API payante. React, TypeScript, Vite, Tailwind, Lucide, Zustand, Zod, Konva, Three.js avec React Three Fiber et Drei, IndexedDB avec Dexie. Immer, shadcn/ui, Rapier, Web Workers ou WebAssembly selon besoin démontré. Backend ultérieur en Python et FastAPI. Pas d’installation anticipée de la pile IA.
- Identité originale d’outil de dessin. Fond #111315, panneaux #191C20, surfaces #24282D, texte #F5F5F5, accent #FF793D réservé aux actions et sélections. Police locale lisible, chiffres tabulaires, libellés français, infobulles avec raccourcis. Priorité au plan et aux mesures. Pas de page marketing. Formats de contrôle de 1280 × 720 à 1920 × 1080.

### Fin de chaque mission

Exécute les tests ciblés puis les contrôles disponibles, dont pnpm check et, pour les parcours concernés, pnpm test:e2e. Vérifie le diff. Actualise docs/STATUS.md, docs/ROADMAP.md et la documentation affectée. Inscris le numéro, la date, les fichiers clés, les commandes réellement exécutées, leurs résultats, les limites et la prochaine action exacte. Termine par une procédure de vérification manuelle et un verdict « validée », « partielle » ou « bloquée ». Ne commence pas le numéro suivant. Un critère important non vérifié doit rester visible.

## 0.1 • Du dessin à la maquette

### 00 — Initialiser et ouvrir l’application

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute uniquement 00. Inspecte le dépôt, Git, Node et pnpm. Si le projet est vide, crée un workspace pnpm avec apps/web sous React, Vite et TypeScript strict. Ajoute les packages @kukan uniquement avec leur première utilisation. Configure ESLint, Prettier, Vitest et Playwright. Expose à la racine dev, build, preview, lint, format, typecheck, test, test:e2e et check. Check doit réellement vérifier le typage, le lint, les tests unitaires et le build.

Crée une première interface plein écran avec nom du projet modifiable, panneaux rétractables, zone de travail et barre d’état. Ajoute un test de démarrage et un test des panneaux. Crée AGENTS.md avec les conventions et la procédure de reprise, README.md, CONTRIBUTING.md, CHANGELOG.md et docs/PRODUCT.md, ARCHITECTURE.md, GEOMETRY.md, DATA_MODEL.md, DESIGN_SYSTEM.md, ROADMAP.md, STATUS.md, DECISIONS.md, TESTING.md et BACKLOG.md. Garde ces documents courts et attribue à chacun un rôle précis. Reprends les missions 00–24 dans la roadmap. Conserve ce guide intact.

Vérifie le lancement, le build et le rendu à 1280 × 720 et 1920 × 1080. Donne l’adresse locale réellement observée et les commandes de démarrage.
~~~

**À vérifier** — Le projet s’ouvre, son nom se modifie et les deux panneaux se replient sans masquer la zone de travail.

### 01 — Établir la géométrie de référence

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 01. Crée @kukan/core et @kukan/geometry sans dépendance React. Implémente le document versionné, les niveaux, sommets, murs, références stables, matériaux de base et validation Zod. Ajoute conversions, projections, intersections, distances, angles, snapping et transformations inverses écran/monde. Crée, déplace et supprime des murs en préservant les sommets partagés. Rejette les doublons inversés, références cassées et segments nuls. Bloque explicitement les intersections non prises en charge.

Écris une fixture rectangulaire de 5000 × 4000 mm entre axes, murs de 150 mm et hauteur de 2500 mm. Vérifie quatre sommets, quatre murs, périmètre sur axes de 18 m et aire sur axes de 20 m². Vérifie le passage de (5000,4000) au point 3D (5,0,4). Documente les tolérances, les côtés des murs et les arrondis.
~~~

### 02 — Dessiner au clavier et à la souris

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 02. Construis @kukan/editor-2d avec React Konva, relié au modèle par des commandes. Implémente grille adaptative de pas initial 100 mm, zoom ancré sous le pointeur, panoramique au bouton central ou espace + glisser, recentrage F, grille G, sélection V, murs W et rectangle R. Ajoute tracé continu, aperçu coté, capture des sommets avant la grille, Shift orthogonal et Échap pour abandonner le segment temporaire. Affiche l’épaisseur à l’échelle. Conserve les poignées lisibles au zoom. Désactive les raccourcis pendant la saisie.

Teste deux méthodes de création du même rectangle, quatre clics puis fermeture sur le premier sommet, et glisser avec R. Vérifie quatre murs uniques, précision après zoom et absence de segment fantôme après Échap.
~~~

### 03 — Modifier les dimensions et annuler

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 03. Ajoute à l’inspecteur position, longueur, angle, épaisseur et hauteur. Une modification de longueur conserve le départ et déplace le sommet final dans la direction courante, avec mise à jour des voisins. Permets de glisser les sommets, supprimer par Suppr ou Retour arrière et refuser une modification invalide sans perdre le document. Accepte les saisies décimales françaises et affiche les unités.

Implémente l’historique borné par transactions, boutons et Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z et Ctrl+Y. Un glisser produit une action. Exclure caméra et sélection. Teste déplacement partagé, suppression, double annulation, rétablissement, nouvelle modification après annulation et saisie dans un champ.
~~~

### 04 — Fermer les pièces et passer en 3D

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 04. Détecte les contours simples fermés indépendamment du sens de tracé. Calcule les surfaces sur axes et les surfaces intérieures nettes pour les géométries prises en charge. Gère les coins sans trous ni double comptage. Si le calcul net est indisponible, indique-le. Préserve le nom et le sol d’une pièce lors d’une modification non ambiguë.

Crée @kukan/engine-3d avec Three.js, React Three Fiber et Drei. Génère murs et sols depuis le projet, avec matériaux neutres, caméra orbitale, cadrage F, lumière, changement de vue 1/2, sélection cohérente et libération des ressources. Prévois un retour en 2D si WebGL est indisponible.

Teste la fixture 01. Les dimensions intérieures sont 4,85 × 3,85 m, soit 18,6725 m² nets. Vérifie une hauteur de 2,50 m puis 2,80 m après modification. Supprimer un côté doit retirer le sol dérivé. Annuler doit le restaurer. Vérifie la scène au navigateur et ses dimensions par des tests géométriques.
~~~

### 05 — Sauvegarder et valider la v0.1

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 05. Implémente Dexie et IndexedDB, création, liste, renommage, duplication indépendante, suppression confirmée, sauvegarde automatique temporisée et manuelle Ctrl/Cmd+S, réouverture et indicateur fiable. Évite les écritures tardives sur le mauvais projet. Gère quota, erreurs, versions inconnues et import JSON invalide sans écraser le projet courant. Ajoute export JSON versionné, validation et point d’entrée pour migrations. Fournis une démonstration éditable isolée.

Avec Playwright, crée un projet, dessine, modifie, annule, rétablis, passe en 3D, sauvegarde, recharge, exporte et réimporte dans une copie. Compare les données métier et vérifie la persistance des mesures. Rejoue avec un fichier corrompu et une sauvegarde simulée en échec. Contrôle les résolutions 1280 × 720, 1366 × 768, 1440 × 900 et 1920 × 1080. Liste les critères de 0.1 restant à valider.
~~~

## 0.2 • Travailler sur un vrai plan

### 06 — Importer et calibrer

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 06. Ajoute un fond de plan PNG, JPEG, WebP ou PDF via PDF.js avec choix de page, rotation, opacité, verrouillage et masquage. Calibre en cliquant deux points et en indiquant la distance réelle. Stocke la transformation indépendamment de la caméra. Conserve le fond après réouverture et précise comment l’inclure dans un export portable. Limite les tailles et gère les fichiers défectueux.

Teste une ligne de 800 pixels déclarée à 4000 mm. Une seconde ligne de 300 pixels doit mesurer 1500 mm après zoom, rotation et réouverture. Indique les limites pour les photos en perspective.
~~~

### 07 — Construire plusieurs pièces et leurs ouvertures

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 07. Traite d’abord les jonctions L, T et X, le découpage transactionnel, les segments colinéaires et le calcul des faces intérieures. Puis ajoute portes, fenêtres et baies avec position le long du mur, largeur, hauteur, allège et sens d’ouverture. Les vides doivent réellement traverser le mur en 3D. Interromps les plinthes aux portes. Préserve les ouvertures lors des découpes ou refuse une découpe ambiguë. Ajoute plafonds masquables.

Teste deux pièces partageant une seule cloison, une porte de 830 mm et une fenêtre avec allège de 900 mm. Vérifie que le passage ne fusionne pas les pièces, que les ouvertures ne se chevauchent pas et qu’une annulation restaure toutes les relations.
~~~

### 08 — Livrer un plan modifié

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 08. Crée @kukan/exporters. Produis SVG vectoriel groupé par type et PDF coté avec formats A4/A3, orientation, échelle, cartouche, unités, légende et option mobilier. Prévois PNG. Si la feuille est trop petite, avertis et propose une échelle adaptée. Exclure par défaut fond privé, sélection et poignées.

Exporte un mur de 5 m au 1/50. Vérifie par lecture du fichier qu’il mesure 100 mm sur la page imprimée à 100 %. Contrôle les accents, les cotations, les ouvertures et les marges. Confirme que le JSON réimporté permet de poursuivre l’édition.
~~~

## 0.3 • Habiter virtuellement le logement

### 09 — Ajouter des meubles

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 09. Crée un catalogue local avec table, lit, étagère paramétrique, canapé simplifié, lave-linge et réfrigérateur. Autorise l’import GLB local avec limites, contrôle de l’échelle et sans chargement externe implicite. Implémente glisser-déposer, saisie précise, rotation, élévation, duplication, suppression et verrouillage. Distingue dimensions fixes et modifiables. Utilise une seule transformation pour l’empreinte 2D et le volume 3D.

Teste un bureau de 1400 × 700 × 750 mm. Une rotation de 90° échange les dimensions de son emprise alignée sur les axes et conserve sa hauteur. Vérifie la réouverture avec les ressources.
~~~

### 10 — Personnaliser les surfaces

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 10. Implémente matériaux indépendants par face de mur, sols, plafonds, plinthes paramétriques et mobilier. Ajoute couleur, rugosité, métal, texture locale, rotation et échelle physique. Gère les textures manquantes et l’historique. Utilise des ressources originales ou dûment autorisées. Ajoute une vue maquette à murs escamotables sans changer le document.

Teste une cloison bleue d’un côté et blanche de l’autre, puis inverse son orientation. Contrôle qu’un carrelage de 600 mm se répète cinq fois sur 3 m et conserve sa taille après modification du sol.
~~~

### 11 — Marcher dans la scène et l’exporter

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 11. Ajoute une visite première personne ZQSD/WASD, souris, sortie Échap, réglage de la hauteur des yeux, point de départ valide et retour à la maquette. Gère murs, sol, meubles et portes ouvertes ou fermées par colliders dérivés. Évite de traverser une paroi lors d’une baisse de fréquence d’images. Ajoute alertes de chevauchement en édition, export GLB et capture PNG/JPEG.

Traverse une porte ouverte de 830 mm avec un avatar de diamètre adapté. Ferme-la et vérifie le blocage. Réimporte le GLB dans une scène vierge et vérifie le bureau et la hauteur des murs. Mesure la fluidité sur une scène documentée.
~~~

## 0.4 • Sauvegarde distante facultative

### 12 — Synchroniser les projets privés

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 12. Ajoute apps/api avec Python, uv, FastAPI, Pydantic, SQLAlchemy, Alembic et PostgreSQL en Docker Compose de développement. Fournis une authentification éprouvée, une séparation par propriétaire, un stockage privé compatible S3 pour les ressources et une API versionnée. Teste le même document JSON côté client et serveur. Ajoute la synchronisation volontaire, les révisions et une résolution explicite des conflits conservant les deux copies.

Teste hors ligne puis reconnexion, modifications concurrentes et impossibilité pour un deuxième utilisateur de lire le projet ou ses photos. Documente sauvegarde et restauration locale du service. Le dessin sans compte doit toujours fonctionner.
~~~

### 13 — Déléguer les calculs

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 13. Ajoute Redis, Celery, suivi SSE ou équivalent et une tâche réelle de miniature. Sépare files CPU et GPU. Prévois annulation, progression, délais, reprises bornées, idempotence, nettoyage et journalisation sans contenu privé. Documente le worker GPU facultatif sur une machine distincte du serveur Ubuntu avec 12 Go de VRAM.

Teste la soumission répétée, l’arrêt puis la reprise du worker et l’indisponibilité du GPU. Une tâche en attente ne doit jamais bloquer l’éditeur. Distingue essais simulés et matériel réellement testé.
~~~

## 0.5 • Automatiser la lecture du plan

### 14 — Exploiter les tracés PDF

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 14. Extrais les tracés et textes d’un PDF vectoriel, identifie les paires de lignes candidates aux murs, cote l’échelle et signale les incohérences. Représente les propositions sur un calque distinct avec source et justification. Permets acceptation, correction ou rejet puis intégration transactionnelle annulable. Une nouvelle analyse doit conserver les corrections humaines.

Teste un PDF synthétique avec murs, légende et cotations, puis une page scannée. Sur la page sans vecteurs, propose le parcours manuel. Mesure erreurs de longueur, murs oubliés et faux positifs.
~~~

### 15 — Lire les scans et photographies

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 15. Ajoute redressement assisté, nettoyage OpenCV et OCR local pour cotes et noms. Distingue m, cm, mm et virgule décimale. Présente les propositions dans la même revue que 14. Sans référence dimensionnelle fiable, exige une calibration avant génération à l’échelle. Affiche des niveaux indicatifs tant qu’aucune probabilité n’est étalonnée.

Construis un banc d’essai de dix plans synthétiques ou autorisés avec vérité terrain, dont scan incliné, flou et croquis. Publie les mesures par type et les limites. Signale la taille réelle de l’échantillon si les données manquent. N’active jamais une validation automatique silencieuse.
~~~

## 0.6 • Rechercher un produit réel

### 16 — De la référence à un objet à l’échelle

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 16. Accepte marque, référence, EAN ou URL de fiche autorisée. Crée un adaptateur local de test et, si une source autorisée est accessible, un premier connecteur réel. Indique explicitement quand seule la fixture fonctionne. Gère variantes et ambiguïtés. Conserve par champ la source, la date, l’unité et les corrections. Distingue emballage, produit et encombrement porte ouverte. Encadre la récupération des URL par domaines autorisés, validation des redirections, limites de taille et délais. N’accède à aucun réseau privé.

Choisis dans l’ordre un modèle officiel réutilisable et vérifié, un modèle paramétrique, puis un volume coté. Étiquette séparément la précision visuelle et les dimensions. Teste cinq produits dont deux variantes proches et une profondeur manquante. Vérifie que les dimensions inconnues restent visibles et modifiables.
~~~

### 17 — Comparer les aménagements

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 17. Ajoute variantes indépendantes, comparaison avant/après, zones de débattement des portes et tiroirs, passages et dégagements constructeur avec indication de la source. Produis un budget par variante, en centimes, avec quantités, produits possédés, prix manquants, devise et date. Calcule peinture, revêtements et plinthes en déduisant les ouvertures pertinentes. Ajoute rendement, couches et marge configurables. Exporte CSV et XLSX.

Vérifie qu’un objet possédé ne gonfle pas le total, qu’un prix inconnu donne un sous-total incomplet et que deux variantes peuvent déplacer le même canapé indépendamment. Teste une porte de frigo bloquée.
~~~

## 0.7 • Lumière et photographie

### 18 — Préparer la lumière et le cadrage

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 18. Ajoute nord du plan, date, fuseau, heure et localisation facultative. Calcule la direction solaire avec une bibliothèque vérifiée et teste des valeurs de référence documentées. Gère luminaires, intensité, température de couleur, interrupteurs, exposition, cadrages enregistrés et ambiances. Prévois des niveaux de qualité et mesure leur coût. Identifie les obstacles extérieurs inconnus et les approximations.

Compare deux heures et deux saisons depuis la même caméra. Contrôle la sauvegarde et l’absence de coordonnées géographiques dans les exports publics par défaut.
~~~

### 19 — Rendre avec Blender

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 19. Crée un worker Blender Cycles sans interface. Transmets une révision figée, caméra, matériaux, textures, unités, sources lumineuses et orientation. Exécute uniquement des scripts internes. Commence par un aperçu basse résolution, puis propose 1080p, 1440p et 4K. Ajoute progression, annulation et récupération privée du résultat. Mesure durée et mémoire sur le matériel disponible.

Vérifie le cadrage avec trois repères connus, une porte et un meuble coté. Une modification faite après soumission ne doit pas déplacer les objets dans le rendu en attente. Documente les divergences visuelles. Si Blender ou le GPU manque, livre les tests indépendants et indique ce qui reste à rendre.
~~~

## 0.8 • Reconstruire l’existant

### 20 — Capturer et aligner des photographies

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 20 comme prototype isolé. Crée un parcours mobile de capture guidée avec recouvrement, angles, sol, plafond, mesure connue et import vidéo facultatif. Permets sélection et suppression des clichés. Retire les métadonnées de localisation des copies partagées. Aligne les vues sur le plan avec correspondances éditables. Compare une méthode manuelle à une reconstruction multivue locale si disponible.

Teste sur une pièce autorisée ou synthétique, avec une seconde distance réservée au contrôle. Mesure l’erreur, repère flou et zones cachées, et conserve le plan validé en cas d’échec.
~~~

### 21 — Retrouver les objets et les matériaux

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 21. Propose des masques d’objets corrigibles, rapproche les observations d’un même objet sur plusieurs clichés et estime les matériaux visibles. Compare au moins une méthode simple et une méthode IA locale si disponible et compatible avec les licences. Associe chaque hypothèse à ses photos et aux mesures de référence. Permets de remplacer une hypothèse par un produit du catalogue. Conserve distinctes la couche visuelle et la géométrie modifiable.

Teste une chaise partiellement cachée et un mur sous deux éclairages. Vérifie l’absence de doublon après validation et indique l’incertitude des faces invisibles. Documente la VRAM observée, sans extrapoler une compatibilité non testée.
~~~

### 22 — Proposer trois états du logement

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 22. Produis trois variantes réversibles à partir des objets validés. Fidèle conserve les objets visibles, Rangé masque le désordre sélectionné et Vide conserve l’architecture et les installations fixes. Permets de reclasser chaque objet. Signale les surfaces reconstruites derrière les meubles. Ajoute comparaison photo et scène à cadrage comparable. Ne modifie jamais les photos originales.

Sur la même pièce encombrée, vérifie que retirer virtuellement un canapé ne supprime ni les prises ni le mur et que le retour en mode Fidèle retrouve l’état initial. Mesure ce qui est réellement éditable.
~~~

## Après la v0.8 • Extensions indépendantes

### 23 — Choisir une extension à la fois

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 23 uniquement pour la première extension encore non traitée de la liste, sauf si je donne une autre priorité. A. Étages, escaliers, plafonds inclinés, balcons et terrasses. B. Import SVG et échanges DXF avec vérification d’échelle. C. Échanges IFC avec rapport des propriétés perdues. D. Panorama 360° et vidéo MP4. E. Partage privé révocable puis collaboration et conflits. F. Consultation mobile, USDZ et essai WebXR. G. Assistant d’aménagement proposant des variantes à valider. H. Prototype de vérification du trajet de livraison d’un meuble.

Pour l’extension choisie, définis un cas d’usage, un test mesurable et une limite explicite. Livre un parcours de bout en bout avec test de non-régression. Documente son état séparément. N’active aucun partage réel. Arrête-toi après cette extension.
~~~

### 24 — Préparer une exploitation durable

~~~text
Lis KUKAN-CODEX.md et applique son contrat commun. Exécute 24. Prépare Docker Compose développement et production distincts, configuration Traefik d’exemple, GitLab CI, migrations, sauvegardes, restauration, supervision, contrôle des droits et rétention des photos. Vérifie les licences des ressources distribuées et documente les limites matérielles. Utilise des secrets factices identifiés en exemple uniquement. Prévois la désactivation des workers GPU et la continuité de l’édition locale.

Teste sur une pile isolée avec données synthétiques, notamment restauration après perte simulée du stockage de test et retour à la version précédente. Documente les opérations. Ne touche à aucun serveur réel et ne publie rien.
~~~

## Prompts à réutiliser

### R — Reprendre après une interruption

~~~text
Lis KUKAN-CODEX.md, AGENTS.md et docs/STATUS.md s’ils existent. Inspecte Git et les tests. Identifie la dernière mission commencée mais non validée. Reprends-la au premier critère manquant, sans écraser les travaux présents ni réinitialiser le projet. Si l’état est ambigu, compare le code aux critères du guide et explicite ton choix. Si tout est validé, indique le prochain numéro et attends mon choix. Applique le contrat commun et actualise l’état avec les preuves.
~~~

### B — Corriger un problème

~~~text
Lis le contrat commun de KUKAN-CODEX.md. Voici le problème observé dans la version actuelle.

Action effectuée — [décrire les gestes ou la commande]
Résultat obtenu — [décrire ou joindre une capture]
Résultat attendu — [indiquer le comportement voulu]

Reproduis le problème sur une copie ou une fixture minimale. Ajoute un test qui le révèle, corrige la cause puis rejoue ce test et les parcours voisins. Si tu ne peux pas le reproduire, indique précisément ce qui manque. Ne change pas de mission. Préserve les sauvegardes et mets à jour docs/STATUS.md.
~~~

### A — Auditer une version

~~~text
Lis KUKAN-CODEX.md et le dépôt. Audite la dernière version travaillée en repartant de ses critères d’acceptation. Vérifie les étapes précédentes qui pourraient avoir régressé. Rejoue sur un projet neuf puis une sauvegarde plus ancienne. Examine géométrie, unités, historique, import, persistance, synchronisation des vues, confidentialité, accessibilité et performances selon le périmètre. Mesure ce que tu peux réellement tester.

Consigne chaque défaut avec reproduction, gravité et preuve dans docs/audits/. Classe P0 les pertes de données ou blocages, P1 les erreurs majeures, P2 les défauts secondaires et P3 les améliorations. Corrige les défauts reproductibles du périmètre, ajoute les tests de régression et relance les contrôles. Donne un verdict avec les critères restant à vérifier. N’entame aucune fonctionnalité suivante.
~~~

### L — Préparer une livraison locale

~~~text
Lis KUKAN-CODEX.md et le dernier audit. Vérifie l’absence de P0/P1 ouverts et la couverture des critères de la version cible. Si un contrôle essentiel manque, rapporte-le et laisse la version en préparation. Sinon, teste l’installation à partir du verrouillage dans un dossier isolé, le build et le lancement. Actualise README, CHANGELOG, compatibilité des sauvegardes et procédure de retour arrière. Inspecte le contenu des fichiers livrables pour exclure secrets et données privées. Propose un message de commit et un tag. Ne crée ni commit, ni tag, ni publication.
~~~

## Commandes de contrôle après la mission 00

Depuis la racine du dépôt, ces commandes sont les scripts attendus. Codex doit documenter tout prérequis supplémentaire dans le README. Lance le serveur dans un terminal et les tests dans un second.

~~~powershell
pnpm install
pnpm dev
~~~

~~~powershell
pnpm check
pnpm test:e2e
~~~

Avant de modifier une vraie sauvegarde, conserve une copie JSON et ses ressources associées. Pour le premier essai, utilise la fixture du rectangle. Le guide décrit un développement à réaliser. Les numéros ne constituent pas une preuve d’implémentation.
