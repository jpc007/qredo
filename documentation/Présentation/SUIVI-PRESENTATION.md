# QREDO – Suivi de la présentation

Point de reprise pour toute modification de la présentation. À lire avant de toucher à quoi que ce soit dans ce dossier.

État au 3 décembre 2026 (20:15) : version 1 livrée. Trois modifications sont demandées et restent à faire (voir « À faire »).

## Consignes de Jean

- Présentation en **français uniquement** (public francophone), **6:00 au total**.
- Source : le mode d'emploi français `..\QREDO-Mode-emploi-FR.docx` / `.pdf`.
- **Uniquement les vraies captures** de `..\images\` et le **vrai QR code** `..\qredo-fond-ecran-1082x2426.png` : aucune fausse image, aucune vidéo générée par IA.
- Voix off façon commentateur, avec de petits effets sonores calés sur l'animation.
- Deux supports à comparer : la page web animée et le PowerPoint animé.
- Le mode d'emploi est fait par le Claude de VS Code ; la présentation, par Claude (chat/voix).

## À faire

1. **Ajouter une rubrique « Envoi du dossier médical en PDF ».** C'est le seul ajout prévu. Il faut les vraies captures de cette fonction (dans `..\images\fr\`) et le passage correspondant du mode d'emploi. Ajouter une scène dans `sources\scenes.json` (sans doute après `s13c`, « Carte portefeuille et partage »), puis recaler les durées pour rester à 6:00.
2. **Retirer « gratuit » de la voix off de conclusion** (scène `s15`). Texte actuel : « QREDO. Gratuit, sans compte, et vos données restent chez vous. … ». Il faut régénérer `audio\s15.mp3`.
   À décider avec Jean : « gratuit » apparaît aussi dans la scène `s02` (point « Gratuit, sans compte, sans publicité » et voix « QREDO est gratuit, sans compte et sans publicité »), ainsi que sur la diapo de fin du PowerPoint (« Gratuit · Sans compte · Vos données restent sur votre appareil »).
3. **Retirer l'URL `jpc007.github.io/qredo`**, qui ne doit apparaître nulle part. Elle se trouve à trois endroits :
   - scène `s03` « Installer en trente secondes », premier point (`sources\scenes.json`) ;
   - scène de fin de la page web (`sources\template.html`, bloc `class="url"`) ;
   - diapo de fin du PowerPoint (`sources\build_pptx.js`, `addText('jpc007.github.io/qredo', …)`).
   Attention : les captures elles-mêmes ne montrent pas l'URL, mais le mode d'emploi la mentionne. Ne pas la reprendre.

Après ces changements, reconstruire la page web **et** le PowerPoint (voir « Reconstruire »).

## Ce qui a été livré

| Fichier | Rôle |
|---|---|
| `QREDO-presentation.html` | Page web animée 16:9, 18 scènes, voix off et effets sonores synthétisés (Web Audio). Polices et animations (GSAP) intégrées : fonctionne hors ligne. Lit les captures dans `..\images\` et `..\qredo-fond-ecran-1082x2426.png`, et les voix dans `audio\`. Touches : Espace, ← →, F. |
| `QREDO-presentation.pptx` | 18 diapos, transitions Morph, voix off intégrée et lancée automatiquement, avance automatique calée sur la voix. Texte de la voix off dans les notes. Contient une copie des captures telles qu'elles étaient vers 19:30. |
| `QREDO-storyboard-voix-off.txt` | Déroulé minuté : images et texte de chaque scène. |
| `audio\s01.mp3 … s15.mp3` (18 fichiers) | Voix off : voix française Kokoro (`ff_siwis`, vitesse 0,9), générée en local. |
| `voix_off.json`, `regenerer_voix_edge.py` | Pour régénérer la voix avec Microsoft Denise (`pip install edge-tts`). Recaler ensuite les minutages du PowerPoint. |
| `sources\` | Tout ce qu'il faut pour reconstruire (voir plus bas). |

## Déroulé (6:00)

| # | Début | Id | Scène | Captures |
|---|---|---|---|---|
| 01 | 0:00 | s01 | Une urgence | qredo-fond-ecran-1082x2426.png |
| 02 | 0:21 | s02 | QREDO en bref | fr/01-accueil |
| 03 | 0:46 | s03 | Installer en trente secondes | common/install-dialog, common/home-icon |
| 04 | 1:06 | s04 | Se repérer d'un geste | fr/03-liseré, fr/02-menu-langue |
| 05 | 1:28 | s04b | Une seconde langue | common/ar-seconde-langue, common/ar-listes-bilingues |
| 06 | 1:48 | s05 | Identité | fr/04-identite, fr/05-date-fleches |
| 07 | 2:06 | s06 | Allergies et maladies | fr/06-allergies, fr/07-maladies |
| 08 | 2:23 | s07 | Maladie rare : l'ORPHAcode | fr/08-maladie-rare |
| 09 | 2:48 | s08 | Médicaments | fr/09-medicaments |
| 10 | 3:13 | s09 | Volontés et contacts | fr/12-volontes, fr/13-contacts |
| 11 | 3:32 | s10 | Documents médicaux | fr/14-cadrage, fr/16-documents |
| 12 | 3:52 | s11 | Votre QR code vital | fr/17-qr-code, fr/18-qr-plein-ecran |
| 13 | 4:08 | s12 | Sur l'écran de verrouillage | fr/19-fond-ecran, qredo-fond-ecran-1082x2426.png |
| 14 | 4:28 | s13 | Sauvegarde et cadenas | fr/21-consigne-sauvegarde, fr/22-cadenas |
| 15 | 4:46 | s13b | Fiche vide ? On restaure | fr/24-fiche-vide, fr/23-quitter |
| 16 | 5:05 | s13c | Carte portefeuille et partage | fr/20-transferer, 21-carte |
| 17 | 5:24 | s14 | Côté secouriste (scan du vrai QR code) | qredo-fond-ecran-1082x2426.png |
| 18 | 5:46 | s15 | Conclusion | fr/01-accueil |

Les scènes s04b, s13b et s13c ont été ajoutées par Claude pour remplir les 6 minutes (elles viennent du mode d'emploi). Elles peuvent être raccourcies pour faire de la place à la rubrique PDF.

## Reconstruire (dossier `sources\`)

- `scenes.json` : **la référence**. Pour chaque scène : titre, sur-titre, captures, points affichés, texte de la voix off, mise en page (`lock`, `phone`, `duo`, `scan`, `end`).
- `tts_part.py` : génère `audio/<id>.wav` avec Kokoro (`kokoro-onnx`, modèle `kokoro-v1.0.int8.onnx` + `voices-v1.0.bin`, téléchargeables depuis les releases GitHub de thewh1teagle/kokoro-onnx).
- `build_html.py` : convertit en MP3, calcule les durées (voix + 1,3 s d'entrée + marge égale pour arriver à 360 s), puis écrit la page web, `timing.json`, le storyboard et `voix_off.json`. Utilise `template.html` et `inject.py` (polices @fontsource et GSAP 3.12.5 intégrés depuis npm).
- `build_pptx.js` (pptxgenjs) puis `post_pptx.py` : construisent le PowerPoint à partir de `timing.json`. Le post-traitement ajoute la lecture automatique de la voix, la transition Morph (avec repli en fondu) et l'avance automatique.

Ordre : modifier `scenes.json` → `tts_part.py 0` (ou une seule scène) → `build_html.py` → `build_pptx.js` → `post_pptx.py raw.pptx QREDO-presentation.pptx`.

## Points connus

- **Android / Chrome du GSM :** ouverte depuis la mémoire du téléphone, la page web perd ses captures et sa voix, car Chrome bloque l'accès aux dossiers voisins. Deux solutions : une version en un seul fichier, avec captures et MP3 intégrés (environ 25 Mo, pas encore faite), ou un hébergement en ligne. Le PowerPoint, lui, fonctionne sur Android avec l'application PowerPoint.
- **Pas encore testé dans le vrai PowerPoint :** la lecture automatique de la voix et Morph. Le contrôle a été fait avec LibreOffice : mise en page correcte.
- **La voix Kokoro** n'a pas été écoutée par Claude : à valider à l'oreille.
- **Les captures de `..\images\`** ont été régénérées pendant la réalisation. La page web lit toujours la dernière version ; le PowerPoint doit être reconstruit pour en profiter.
