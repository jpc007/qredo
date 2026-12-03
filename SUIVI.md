# QREDO – Suivi du projet et reprise

_État des lieux au **3 décembre 2026** (soir) – application **v1.9.0** en ligne (POC)_

> **À lire en premier lors d'une reprise.** Tâches détaillées : [TODO.md](TODO.md) ; fonctionnement technique :
> [README.md](README.md) ; historique complet des versions : plus bas.

---

## 🔁 Reprise – où on en est (3 décembre 2026)

**En ligne :** <https://jpc007.github.io/qredo/> – v1.9.0 (tout est poussé sur `main`). Point de retour Git : étiquette
`v1.3.2` (avant police/icônes).

**Fait le 3 décembre (v1.0.7 → v1.9.0), en résumé :**
- Sauvegarde : fichier unique `QREDO-sauvegarde.json` **contenant aussi les photos** (fichier maître v2), dossier
  `Documents/QREDO`, restauration guidée (bandeau « fiche vide »), question « Quitter QREDO ? », consigne « Remplacer ».
- Incident du Dr Bodson analysé (adb sur son S25) : données effacées par « Effacer les données de navigation » de
  Chrome → avertissement dans l'appli et le mode d'emploi.
- Interface : date à flèches sécurisée, liseré latéral de raccourcis, rubriques repliables, cadenas (lecture seule +
  rappel au toucher), police Roboto intégrée, icônes dessinées, disquette seule.
- Documents médicaux (photos) + **cadrage automatique** (détecteur maison, coins réglables).
- Langues : **arabe** (droite à gauche) et **chinois** ; seconde langue des noms médicaux (FR/NL/DE/EN, langue du
  pays proposée, redemandée en revenant sur arabe/chinois) ; saisie en lettres latines contrôlée.
- Rubriques **Maladie rare** (liste Orphanet intégrée hors ligne, 7 968 maladies, code ORPHA dans le QR) et
  **Grossesse en cours** ; « Cirrhose » sans « du foie ».
- **📤 Envoyer mon dossier médical** (v1.9.0) : PDF complet (synthèse anglaise + dossier dans la langue de l'appli +
  photos) envoyé via le menu Partager d'Android (adresse copiée à coller dans « À »).
- **Modes d'emploi FR / EN / NL** (Word + PDF, 29 p.) avec captures réelles sur l'émulateur Android.

### 📌 À faire en priorité à la reprise
1. **Mode d'emploi** : ajouter **uniquement** le chapitre « Créer et envoyer mon dossier médical en PDF »
   (v1.9.0) dans `tools/manual/content/fr.mjs` (+ `en.mjs`, `nl.mjs`), refaire les captures de cette partie
   (`node capture-emulator.mjs` – ajouter les écrans de la carte « Envoyer » et de la fenêtre « Votre dossier est
   prêt »), puis régénérer Word + PDF (voir pense-bête en bas).
2. **Présentation** : l'utilisateur la **refait lui-même** avec Claude Desktop (« version 10 »). Dossier de travail :
   `documentation/Présentation/` (page HTML animée, PPTX avec voix off, storyboard, `audio/`). À intégrer les
   nouveautés (envoi PDF, Orphanet, arabe/chinois, cadrage…).
   - ⚠️ La présentation utilise `documentation/qredo-fond-ecran-1082x2426.png`, **volontairement non publié** (son QR
     contient « Jean-Pierre », né le 20/01/1968 : possiblement des données réelles). Le régénérer avec le patient de
     test fictif avant toute publication de la présentation.
   - `documentation/Présentation.lol` = archive zip du même dossier (non publiée, doublon de 16 Mo).
3. **Tester l'envoi du PDF avec Gmail sur un vrai téléphone** (Pixel ou Samsung du Dr Bodson ; sur l'émulateur, Gmail
   n'a pas de compte).
4. **Publication GitHub** : la publication échoue presque à chaque premier essai (« No artifacts named
   github-pages ») → relancer (`gh run rerun`) ; corriger `.github/workflows/pages.yml` (versions des actions).
5. Relectures par des natifs : arabe et chinois (termes listés dans TODO.md).

### 🖥️ Outils de travail sur ce PC
- **Émulateur Android** : `%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe -avd Louisia_Demo` (Pixel 8, Android 16,
  Chrome 133). Chrome y est réglé sans écrans d'accueil ; un raccourci QREDO (plein écran) est sur l'écran d'accueil.
- **Appli en local pour l'émulateur** : servir `app/` sur le port 5599 (Go Live sur 5599 ou petit serveur Node), puis
  `adb -s emulator-5554 reverse tcp:5599 tcp:5599`, ouvrir le raccourci QREDO.
- **Pixel 10 de l'utilisateur** : série 62110DLCR003QH ; **Samsung S25 Ultra du Dr Bodson** : RZCY12P9LTW (débogage USB
  activé le 3/12 : penser à lui faire réactiver le « Blocage automatique »).

---

## ⚠️ Étape majeure à venir : passage sur le serveur définitif

Le POC tourne aujourd'hui sur **GitHub Pages, sur un compte personnel** (`jpc007`). C'est suffisant pour
tester, mais **pas pour durer** : on va passer **bientôt sur un serveur réel** dédié au projet.

- Pas de problème RGPD à ce stade : **aucune donnée patient n'est exposée à distance**. Tout reste dans
  le téléphone (ou l'ordinateur) du patient ; le site ne sert que le code de l'application et la base
  publique des médicaments.
- Le changement d'adresse demandera une **migration** des utilisateurs : l'application installée et ses
  données sont liées à l'adresse du site → prévoir l'export / import du fichier de sauvegarde, et un
  message dans l'ancienne version invitant à passer sur la nouvelle adresse.

### 📌 Ordre du jour de la prochaine session (sur le serveur définitif)

1. **Choisir et préparer le serveur** (hébergeur, nom de domaine, ex. `qredo.be`, HTTPS).
2. **Migrer** le site (le dossier `app/` + la génération hebdomadaire de la base SAM).
3. **Ajouter les PDF** à l'application, téléchargeables depuis l'appli :
   - mode d'emploi (`documentation/QREDO-Mode-emploi.pdf`) ;
   - guide d'installation iPhone (`documentation/QREDO-Installation-iPhone.pdf`).
4. Vérifier la **licence SAM** (AFMPS / eHealth) avant la mise en ligne définitive (voir TODO).
5. Mettre en place l'**alerte e-mail « code de boîte inconnu »** (nécessite le serveur ; voir TODO).

---

## Où trouver quoi

| Élément | Adresse / emplacement |
| --- | --- |
| Application en ligne (POC) | <https://jpc007.github.io/qredo/> (démo : `?exemple=1` à `?exemple=5`) |
| Dépôt du code | <https://github.com/jpc007/qredo> (public) |
| Application (code) | `app/` – HTML / CSS / JavaScript, sans compilation |
| Base médicaments (génération) | `tools/sam/build-drug-db.py` (exécuté par GitHub Actions) |
| Publication | `.github/workflows/pages.yml` (à chaque envoi + chaque lundi 04:00 UTC) |
| Modes d'emploi FR / EN / NL (29 p.) | `documentation/QREDO-Mode-emploi-FR.pdf` (et `-EN`, `-NL`, + `.docx`) |
| Guide installation iPhone (4 p.) | `documentation/QREDO-Installation-iPhone.pdf` / `.docx` |
| Génération des documents | `tools/manual/` : `capture-emulator.mjs` (captures sur l'émulateur Android `Louisia_Demo`), `content/<langue>.mjs` (texte), `build-manual-ml.mjs` (Word), `export-pdf.ps1` (PDF) |
| Mémo des tâches | `TODO.md` |
| Cahier des charges du Dr Bodson | `MinimumlRequierement/` – **sur le PC uniquement**, volontairement **hors dépôt** (document de tiers) : à sauvegarder à part |

---

## Ce que fait l'application (description du 26 novembre, v1.0.6 – voir la reprise ci-dessus et l'historique pour la suite)

**Principe** : le patient remplit son dossier (en français ou dans l'une des 7 langues) ; l'appli produit un
**QR code en anglais médical** (ASCII, ≤ 900 octets visés) à mettre en **fond d'écran de verrouillage**. Un
secouriste le lit sans déverrouiller le téléphone ni Internet. Données **uniquement sur l'appareil**.

### Rubriques du dossier
Identité (avec adresse) · Allergies (Grave / Modérée / Légère) · Implants · Maladies · **Handicap** ·
**Opérations chirurgicales** (+ année) · **Dernière hospitalisation** · Médicaments · **Vaccins** (+ date de la
dernière injection) · Volontés (directives, refus de transfusion, DNR) · Mesures · Personnes à prévenir ·
**Personne de confiance** · Médecin traitant · **Médecins spécialistes** · **Assurances** (nom, n° de police,
type) · Remarque. Bandeau **« Dernière mise à jour »** en tête (heure locale + UTC).

### Fonctions
- **QR vital** en anglais médical, jauge d'octets, plein écran ; date `UPDATED: … UTC`.
- **Fond d'écran** (QR centré) par modèle de téléphone ; aide adaptée Android / iPhone.
- **Transfert PC → téléphone** : image, scan du QR (import), fichier de sauvegarde `.json`.
- **Carte portefeuille** imprimable ; **Offrir QREDO** (QR de l'adresse de l'appli).
- **Médicaments** : base officielle belge **SAM** (≈ 14 400 produits ; nom commercial → molécule + dose),
  **scan de la boîte** sur mobile (DataMatrix GTIN / code-barres CNK, puis **OCR** du nom en secours),
  **avis d'interactions** (table de base, ~50 règles, à faire valider).
- **7 langues** d'interface (FR, EN, DE, NL, IT, PT, ES), traductions intégrées (aucun service en ligne).
- **Heure fiable** : heure UTC du serveur (en-tête HTTP `Date`, serveur synchronisé NTP).
- **Hors ligne** (service worker), installable (PWA), mises à jour automatiques + bouton « Mettre à jour ».
- **5 patients de test fictifs**.

### Choix techniques importants
- PWA statique, **aucun serveur applicatif**, aucune donnée patient transmise.
- Bibliothèques embarquées (aucun CDN) : qrcode-generator (MIT), jsQR (Apache-2.0), zxing-wasm (MIT),
  Tesseract.js (Apache-2.0).
- Le QR reste **identique quelle que soit la langue** ; compatibilité ascendante des anciens QR / dossiers.
- Scan des boîtes **désactivé sur ordinateur** (détection Android / iOS).

---

## Historique des versions

| Version | Contenu |
| --- | --- |
| 0.1 – 0.5 | POC : formulaire, QR, fond d'écran, carte, transfert, PWA, patients de test, QR centré |
| 0.6 – 0.9 | Adresse ; retrait « anaphylaxie » ; retrait rubrique anticoagulants ; **base SAM** |
| 1.0.0 | **Scan des boîtes** (DataMatrix / CNK) – mobile uniquement |
| 1.0.1 | **7 langues** + **OCR** du nom des boîtes |
| 1.0.2 | **Avis d'interactions** médicamenteuses |
| 1.0.3 | **Médecins spécialistes** |
| 1.0.4 – 1.0.5 | Aide fond d'écran iPhone ; **opérations chirurgicales** |
| 1.0.6 | **Date de mise à jour UTC**, personne de confiance, handicap, hospitalisation, vaccins, assurances |
| 1.0.7 | **Fichier de sauvegarde unique** `QREDO-sauvegarde.json` réécrit à chaque sauvegarde (Android : dossier Download / Téléchargements, sans droits admin), bouton 💾, question **« Quitter QREDO ? »** au bouton Retour, mémoire du navigateur protégée contre l'effacement automatique (3 déc. 2026) |
| 1.0.8 | **Date de naissance à flèches** ▲/▼ (jour, mois, année) au lieu du calendrier du téléphone : départ en 1960, appui maintenu = défilement rapide, jour et année tapables, âge affiché (3 déc. 2026) |
| 1.1.0 | **Mes documents médicaux** : photographier (appareil photo du téléphone) ou importer radios, ECG, analyses… ; type, date, note ; vignettes, plein écran avec zoom ; photos réduites (2000 px, ~100–600 Ko) gardées dans l'appli (IndexedDB) ; **dossier QREDO** sur le téléphone (fiche + `documents/*.jpg`) pour sauvegarder et **restaurer** (3 déc. 2026). Étape suivante : détection du cadre + coins réglables |
| 1.1.1 | Consigne à l'écran : choisir **Documents** pour le dossier QREDO (Android refuse la racine et Download). Testé sur Pixel 10 : `Documents/QREDO/QREDO-sauvegarde.json` + `documents/*.jpg` |
| 1.2.0 | **Liseré latéral** de raccourcis (icônes des rubriques, bulle + vibration en glissant, ≤ 14 % de la largeur, taille adaptée à l'écran) ; **rubriques repliables** avec résumé (« ✓ 3 » / « vide ») ; **cadenas** 🔒 (dossier en lecture seule, texte lisible) ; **date sécurisée** (flèches = vrai appui seulement, date verrouillée « ✏️ Modifier », « ↶ Annuler ») ; titres plus visibles (3 déc. 2026) |
| 1.2.1 | **Cadrage des documents** : après la photo, 4 coins proposés sur les bords détectés (détecteur léger maison, quelques ms, sans bibliothèque), réglables au doigt avec loupe ; image redressée, option « contraste renforcé » ; « garder la photo entière » (3 déc. 2026) |
| 1.2.2 | Suite à l'incident du Dr Bodson (données effacées par « Effacer les données de navigation » de Chrome) : **bandeau « fiche vide → restaurer »** au démarrage ; **consigne avant la fenêtre d'Android** (toucher le fichier existant → « Remplacer », ou choisir Documents) ; **restauration par fichier retenu** pour les sauvegardes suivantes (plus de copie « (1) ») ; **avertissement Chrome** dans l'appli et le mode d'emploi (3 déc. 2026) |
| 1.3.0 | **Fichier maître v2** : `QREDO-sauvegarde.json` contient la fiche ET les photos (copie exacte des JPEG en base64, sans perte) → une restauration remet tout automatiquement ; photos nommées **`QREDO_photo_001_RX_2024-04-02.jpg`** (numéro fixe, type, date) ; anciennes sauvegardes toujours lisibles (3 déc. 2026) |
| 1.3.1 | Maladies : « Cirrhose du foie » → **« Cirrhose »** (remarque du Dr Bodson) ; QR `CIRRHOSIS` ; anciens dossiers et anciens QR convertis automatiquement (3 déc. 2026) |
| 1.3.2 | Bouton de sauvegarde : **la disquette seule** (plus de texte « Sauvegarder », qui débordait sur le titre), bouton carré comme le cadenas (3 déc. 2026) |
| 1.4.0 | **Police intégrée Roboto** (OFL, 72 Ko, hors ligne) : même dessin et même taille de texte sur tous les téléphones (le Samsung prenait SamsungOne, plus large) ; **disquette et cadenas dessinés en SVG** (identiques partout, au lieu des emojis de chaque marque). Point de retour : étiquette Git `v1.3.2` (3 déc. 2026) |
| 1.4.1 | Dossier verrouillé : un **appui** sur un champ fait **pulser le cadenas** (halo, petite vibration) + message « touchez le cadenas en haut, à côté de QREDO » ; un **glissé** pour faire défiler ne déclenche jamais ce rappel (événement « click » = appui bref sans déplacement) (3 déc. 2026) |
| 1.5.0 | **Arabe** (8e langue, intitulés seulement) : mise en page **de droite à gauche** (liseré à gauche), police Noto Sans Arabic intégrée, chiffres occidentaux ; **langue des noms médicaux** (seconde langue FR/NL/DE/EN, demandée une fois pour AR/IT/PT/ES, français par défaut) : listes **bilingues** (libellé + terme du médecin), suggestions dans cette langue ; **saisie en lettres latines** (champ signalé + message si lettres arabes, cyrilliques…) ; fond d'écran / carte : anglais + arabe pour les secouristes (3 déc. 2026) |
| 1.6.0 | **Chinois simplifié** (9e langue, intitulés seulement, police chinoise du téléphone) avec la même logique bilingue ; seconde langue proposée = **langue du pays** d'après les langues du téléphone (ex. zh + nl-BE → Nederlands), sinon français ; contrôle des lettres latines étendu à la ponctuation chinoise pleine largeur (3 déc. 2026) |
| 1.6.1 | Seconde langue **redemandée** quand on revient sur l'arabe ou le chinois depuis une langue à lettres latines (choix précédent présélectionné) ; pas entre arabe et chinois (3 déc. 2026) |
| 1.7.0 | Deux rubriques repliables entre Maladies et Handicap : **🧬 Maladie rare** et **🤰 Grossesse en cours** (texte libre chacune) ; lignes QR `RARE DISEASE:` et `PREGNANCY:` juste après `CONDITION:`, relues à l'import ; 9 langues (3 déc. 2026) |
| 1.8.0 | **Maladie rare reliée à Orphanet** : liste officielle intégrée (7 968 maladies actives, noms + synonymes en FR/EN/DE/NL/IT/PT/ES, CC BY 4.0), recherche **sans connexion** dans la langue des noms médicaux ; maladie reconnue → QR `RARE DISEASE: MARFAN SYNDROME (ORPHA:558)` (nom anglais officiel + code ORPHA, seulement si reconnue) ; lien vers la fiche Orphanet (conduite à tenir en urgence). Liste régénérée par `tools/orpha/build-orpha-db.py` (≈ 1 fois par an) (3 déc. 2026) |
| 1.8.1 | Base interne (IndexedDB) libérée quand une autre page en a besoin (évitait un blocage de la sauvegarde) ; traduction automatique du navigateur désactivée. **Modes d'emploi FR / EN / NL** (Word + PDF, 29 p.) avec captures réelles sur émulateur Android (`tools/manual/capture-emulator.mjs`, `build-manual-ml.mjs`, `content/*.mjs`) (3 déc. 2026) |
| 1.9.0 | **📤 Envoyer mon dossier médical** (carte visible seulement cadenas ouvert) : PDF complet dessiné dans le téléphone (page de synthèse **en anglais** avec vignettes des photos, puis tout le dossier **dans la langue de l'appli** — arabe de droite à gauche, chinois…, puis chaque photo en grand) ; envoi par le menu **Partager** d'Android (Gmail…) avec PDF joint et adresse copiée (une appli web ne peut pas remplir le destinataire avec pièce jointe) ; sinon PDF enregistré + messagerie avec l'adresse. Testé sur émulateur Android (3 déc. 2026) |

---

## Points ouverts (résumé – détail dans TODO.md)

- 🔴 **Serveur définitif** + migration + PDF dans l'appli (ordre du jour ci-dessus).
- 🔴 **Licence SAM** à confirmer par écrit.
- 🟠 **Taille du QR** : un dossier complet approche la limite (patient de test Dupont ≈ 835 / 900 octets)
  → choisir les rubriques incluses dans le QR, et/ou **mode « lien »**.
- 🟠 **Relecture médicale** par le Dr Bodson : table d'interactions, listes (allergies, maladies,
  opérations, vaccins, handicaps), ordre des informations dans le QR.
- 🟠 Réglementation **dispositif médical (MDR)** pour l'avis d'interactions.
- 🟡 Tests sur **vrais appareils** : iPhone (installation, lecture du QR texte par l'appareil photo), photos
  réelles de boîtes pour l'OCR.
- 🟡 Mode d'emploi et guide iPhone **multilingues**.
- 🟡 Alerte e-mail « code de boîte inconnu » (serveur requis).

---

## Reprendre le travail (pense-bête)

```powershell
# Lancer en local : VS Code -> "Go Live" (Live Server, racine app/)  ->  http://127.0.0.1:5500/?exemple=1
# Base médicaments en local (une fois) :
python tools\sam\build-drug-db.py
# Téléphone Android branché (adb) :
powershell -ExecutionPolicy Bypass -File tools\phone-dev.ps1
# Modes d'emploi FR/EN/NL (émulateur démarré, appli servie sur 5599, adb reverse) :
cd tools\manual ; node capture-emulator.mjs ; node build-manual-ml.mjs
foreach ($l in 'FR','EN','NL') { powershell -ExecutionPolicy Bypass -File export-pdf.ps1 -Docx QREDO-Mode-emploi-$l.docx }
# Ancienne documentation (guide iPhone) :
cd tools\manual ; npm install ; node capture-screenshots.mjs ; node capture-screenshots.mjs --iphone
node build-manual.mjs ; node build-iphone-guide.mjs
powershell -ExecutionPolicy Bypass -File export-pdf.ps1
powershell -ExecutionPolicy Bypass -File export-pdf.ps1 -Docx QREDO-Installation-iPhone.docx
# Publier : git push sur main (GitHub Actions publie et régénère la base SAM)
```

À chaque nouvelle version : incrémenter `APP_VERSION` (`app/js/app.js`) **et** `CACHE_VERSION`
(`app/sw.js`), ajouter tout nouveau fichier à `APP_FILES` dans `app/sw.js`.
