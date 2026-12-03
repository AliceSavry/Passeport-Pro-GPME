# Passeport GRCF — BTS GPME

Application indépendante, sans macros, basée sur les documents BTS GPME fournis. Périmètre : GRCF, activités 1.1 à 1.6.

## Utiliser

La page publiée dans `docs/` propose l’accès en ligne, le téléchargement HTML et les installateurs Mac et Windows. Son mode d’emploi détaille l’installation, la sauvegarde, la reprise et les exports.

- HTML autonome, hors connexion après téléchargement.
- Applications Electron pour macOS Apple Silicon, macOS Intel et Windows x64.
- 6 activités et 29 tâches GRCF ; situations modifiables ; corbeille restaurable.
- Sauvegarde JSON réutilisable entre appareils ; dossier de travail avec copie précédente.
- Fiche Word issue du modèle fourni `ficheAnalyseSPVierge.docx`.
- PDF direct reprenant les rubriques du même modèle ; rendu image haute résolution. La pagination dépend du contenu et peut différer de Word.
- Tableau synoptique Excel sans macros et impression PDF ; noms des formateurs reportés.

Les données personnelles restent sur l’appareil. Elles ne sont pas incluses dans ce dépôt. La mémoire locale n’est pas une sauvegarde indépendante : conserver régulièrement un JSON. Il n’y a pas de synchronisation automatique entre versions.

## Développer et construire

Node.js et pnpm sont requis. Depuis la racine :

```sh
pnpm install --ignore-scripts
node scripts/build.cjs
node tests/core.mjs
pnpm exec electron-builder --mac --publish never
# Sur Windows, ou avec les outils de compilation croisée disponibles :
pnpm exec electron-builder --win --publish never
```

Les fichiers générés sont `docs/app/Passeport_GRCF.html`, `desktop/index.html` et les installateurs du dossier ignoré `release/`. Le programme de compilation télécharge les distributions Electron adaptées.

- `src/` : interface, données du référentiel, modèle Word et tableau Excel intégrés, exports et sauvegarde.
- `src/vendor/pdf-library.js` : pdf-lib et ses dépendances, regroupés pour un fonctionnement autonome.
- `desktop/` : application native, accès limité au dossier explicitement choisi, icônes et licences des composants.
- `docs/` : site GitHub Pages et application web.
- `tests/` : vérifications du modèle de données et des exports, avec des données fictives.

Les applications n’ont pas de certificat de signature Apple/Microsoft ni de notarisation Apple. Leur installation peut être bloquée par le système ou une politique d’établissement. La page web reste disponible. Aucun paramètre de sécurité du système n’est désactivé par l’application.

## Sources et limites

Adaptation des fichiers fournis : `BTS_GPME_PasseportPro.xls` et `ficheAnalyseSPVierge.docx` (documents datés de 2019). Cette adaptation n’est pas une publication officielle de l’Éducation nationale. Les droits des documents sources restent ceux de leurs auteurs. Les licences des bibliothèques PDF sont dans `desktop/LICENSES.txt` ; Electron distribue également ses licences avec les applications.

Les attestations restent à vérifier et signer par les enseignants. Les sélections de tâches ne constituent pas une validation des compétences. Vérifier les consignes applicables à la session d’examen et relire la pagination des sorties.
