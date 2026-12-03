// =====================================================================
// QREDO - Mode d'emploi : contenu FRANÇAIS (langue de référence)
// ---------------------------------------------------------------------
// Mis en page par build-manual-ml.mjs (Word -> PDF). Les autres langues
// (content/en.mjs, content/nl.mjs) ont EXACTEMENT la même structure.
// Blocs : ['h1', texte] ['h2', texte] ['p', texte] ['steps', [...]]
//         ['bullets', [...]] ['callout', 'important'|'conseil'|'note', [...], titre?]
//         ['fig', [[image, légende], ...], largeurPx] ['table', [entêtes], [[...]], [largeurs]]
// Texte : **gras**. Images : NN-nom (captures de la langue) ou common/xxx.
// Public : patients (souvent âgés) et familles, non techniques ; soignants.
// =====================================================================

export default {
  labels: {
    important: '⚠ Important',
    conseil: '💡 Conseil',
    note: 'ℹ Bon à savoir',
    toc: 'Sommaire',
    tagline: 'Mon dossier médical d’urgence en un QR code',
    manual: 'Mode d’emploi',
    version: 'Version {version} – {date}',
    date: 'décembre 2026',
    appAddress: 'Adresse de l’application',
    badges: 'Gratuit · Sans compte · 9 langues · Vos données restent sur votre appareil',
    footer: 'QREDO – Mode d’emploi  ·  page ',
    closing: 'QREDO – QR Electronic Data Organiser · Idée originale : Dr L. Bodson · Application gratuite, version d’essai',
    docTitle: 'QREDO – Mode d’emploi',
  },
  chapters: [
    // ------------------------------------------------------------------
    [
      ['h1', '1. QREDO en bref'],
      [
        'p',
        'QREDO rassemble les informations médicales **vitales** (allergies, maladies, médicaments, personnes à prévenir…) dans un **QR code** placé sur l’**écran de verrouillage** de votre téléphone.',
      ],
      [
        'p',
        'En cas d’urgence, un secouriste ou un médecin lit ce QR code avec son propre téléphone, **sans connaître votre code** et **sans Internet** : il sait tout de suite ce qu’il doit savoir sur vous.',
      ],
      [
        'bullets',
        [
          '**Gratuit**, sans compte, sans publicité.',
          'Vos données restent **sur votre téléphone** : rien n’est envoyé sur Internet.',
          'Interface en **9 langues** ; le QR code, lui, est toujours en **anglais médical**, compris partout.',
          'Fonctionne **hors connexion** une fois installé.',
        ],
      ],
      ['fig', [['01-accueil', 'L’écran principal de QREDO']], 230],
      [
        'callout',
        'note',
        [
          'QREDO est une application web « installable » : elle s’ouvre depuis une icône comme une application classique, mais rien n’est à télécharger sur un magasin d’applications.',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '2. Installer QREDO'],
      ['h2', '2.1 Sur un téléphone Android'],
      [
        'steps',
        [
          'Ouvrez **Chrome** et allez à l’adresse **jpc007.github.io/qredo**.',
          'Touchez le bouton **📲 Installer** en haut de l’écran (ou menu **⋮** de Chrome → **Ajouter à l’écran d’accueil**).',
          'Confirmez avec **Installer** : l’icône **QREDO** apparaît sur l’écran d’accueil.',
          'Ouvrez désormais QREDO **depuis cette icône** : l’application s’affiche en plein écran.',
        ],
      ],
      [
        'fig',
        [
          ['common/install-dialog', 'La fenêtre d’installation de Chrome'],
          ['common/home-icon', 'L’icône QREDO sur l’écran d’accueil'],
        ],
        200,
      ],
      ['h2', '2.2 Sur un iPhone'],
      [
        'p',
        'Ouvrez l’adresse dans **Safari**, touchez **Partager** puis **Sur l’écran d’accueil**. Un guide illustré est disponible à part (« Installation iPhone »).',
      ],
      [
        'callout',
        'important',
        [
          'Utilisez toujours **la même application** (la même icône, le même navigateur) : les données sont enregistrées dans celle où vous les avez saisies.',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '3. Se repérer dans l’application'],
      ['h2', '3.1 La barre du haut'],
      [
        'table',
        ['Bouton', 'À quoi il sert'],
        [
          ['**💾 Disquette**', 'Crée ou met à jour votre **fichier de sauvegarde** (chapitre 10).'],
          ['**🔓 / 🔒 Cadenas**', 'Verrouille le dossier en **lecture seule** pour éviter les modifications par erreur (chapitre 11).'],
          ['**⋮ Menu**', 'Choix de la **langue** de l’application (chapitre 4).'],
        ],
        [2600, 7038],
      ],
      ['h2', '3.2 Le bandeau « Dernière mise à jour »'],
      [
        'p',
        'Il indique quand votre dossier a été modifié pour la dernière fois, et confirme qu’il est **enregistré automatiquement** sur l’appareil. Il dit aussi si votre **fichier de sauvegarde** est à jour.',
      ],
      ['h2', '3.3 Les rubriques repliables'],
      [
        'p',
        'Chaque rubrique (Identité, Allergies, Médicaments…) s’**ouvre ou se ferme** d’un appui sur son titre. Fermée, elle affiche un résumé : **✓ 3** (trois informations remplies) ou **vide**. Les boutons **Tout déplier** et **Tout replier** agissent sur toutes les rubriques.',
      ],
      ['h2', '3.4 Le liseré des raccourcis (côté droit)'],
      [
        'p',
        'La colonne d’icônes sur le côté de l’écran permet d’aller **directement** à une rubrique : touchez une icône, ou **glissez le doigt** le long du liseré — une grande bulle affiche le nom de la rubrique, et vous y êtes en relâchant le doigt.',
      ],
      ['fig', [['03-liseré', 'Glisser le doigt sur le liseré : la bulle « Médicaments »']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '4. Choisir la langue'],
      [
        'steps',
        [
          'Touchez le menu **⋮** en haut à droite.',
          'Choisissez votre langue : **Français, English, Deutsch, Nederlands, Italiano, Português, Español, العربية (arabe), 中文 (chinois)**.',
        ],
      ],
      ['fig', [['02-menu-langue', 'Le menu des langues']], 230],
      [
        'p',
        'Le **QR code ne change pas** : il reste en anglais médical, quelle que soit la langue choisie.',
      ],
      ['h2', '4.1 Seconde langue pour les noms médicaux'],
      [
        'p',
        'Si l’application est en **arabe, chinois, italien, portugais ou espagnol**, QREDO vous demande dans quelle langue vous connaissez **vos médicaments et vos maladies** — celle de votre médecin et de votre pharmacie (français, néerlandais, allemand ou anglais). Les listes s’affichent alors **dans les deux langues**.',
      ],
      [
        'fig',
        [
          ['common/ar-seconde-langue', 'La question de la seconde langue (interface en arabe)'],
          ['common/ar-listes-bilingues', 'Les listes en deux langues'],
        ],
        200,
      ],
      [
        'callout',
        'important',
        [
          'Tout ce que vous **tapez** (nom, adresse, contacts…) doit être écrit en **lettres latines**, comme sur votre carte d’identité : le QR code doit pouvoir être lu par tous les secouristes. Un champ contenant d’autres lettres est encadré en rouge.',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '5. Remplir son dossier'],
      [
        'p',
        'Remplissez les rubriques qui vous concernent ; laissez les autres vides. Tout est **enregistré automatiquement** à chaque modification.',
      ],
      ['h2', '5.1 Identité et date de naissance'],
      [
        'p',
        'La date de naissance se règle avec des **flèches ▲ ▼** au-dessus et en dessous du jour, du mois et de l’année :',
      ],
      [
        'bullets',
        [
          'un **appui** = un pas ; **maintenir le doigt** = défilement rapide ;',
          'on peut aussi **taper** le jour ou l’année (« 62 » devient 1962) ;',
          'une fois remplie, la date est **verrouillée** (« 14 juin 1975 · 51 ans ») : touchez **✏️ Modifier**, ajustez, puis **✓ OK** ;',
          'après un changement, **↶ Annuler** permet de revenir en arrière pendant quelques secondes.',
        ],
      ],
      [
        'fig',
        [
          ['04-identite', 'La date de naissance verrouillée'],
          ['05-date-fleches', 'Les flèches après « Modifier »'],
        ],
        200,
      ],
      [
        'callout',
        'conseil',
        ['Si votre doigt glisse sur une flèche en faisant défiler la page, la date **ne change pas** : seul un vrai appui compte.'],
      ],
      ['h2', '5.2 Allergies'],
      [
        'p',
        'Touchez **＋ Ajouter une allergie**, choisissez ou tapez le produit, puis la gravité (**Grave**, **Modérée**, **Légère**). Si vous n’avez aucune allergie connue, cochez **Aucune allergie connue**.',
      ],
      ['fig', [['06-allergies', 'La rubrique Allergies']], 230],
      ['h2', '5.3 Implants, maladies, handicap'],
      [
        'p',
        'Cochez ce qui vous concerne dans les listes ; la case **Autres** permet d’ajouter ce qui manque (séparé par des virgules).',
      ],
      ['fig', [['07-maladies', 'La liste des maladies']], 230],
      ['h2', '5.4 Maladie rare'],
      [
        'p',
        'Tapez les premières lettres du nom : QREDO propose les maladies de la liste officielle **Orphanet** (près de 8 000 maladies rares, **sans connexion**). Quand la maladie est reconnue, son **code ORPHA** s’affiche (par exemple ORPHA:558 pour le syndrome de Marfan) et il est ajouté au QR code.',
      ],
      [
        'p',
        'Le lien **Fiche Orphanet** ouvre la page de la maladie sur le site d’Orphanet (conduite à tenir en urgence) ; il demande une connexion Internet.',
      ],
      ['fig', [['08-maladie-rare', 'Maladie rare reconnue par Orphanet']], 230],
      ['h2', '5.5 Grossesse en cours'],
      ['p', 'Une ligne libre : nombre de semaines, terme prévu, suivi particulier.'],
      ['h2', '5.6 Opérations, hospitalisation, vaccins'],
      [
        'p',
        'Ajoutez vos **opérations** (avec l’année si possible), votre **dernière hospitalisation** (date, hôpital, raison) et vos **vaccins** (date de la dernière injection).',
      ],
      ['fig', [['11-vaccins', 'Les rubriques, ici repliées avec leur résumé']], 230],
      ['h2', '5.7 Volontés'],
      [
        'p',
        'Indiquez si vous avez des **directives anticipées** (et leur date), si vous **refusez une transfusion sanguine**, ou si vous ne souhaitez **pas être réanimé (DNR)**.',
      ],
      ['fig', [['12-volontes', 'La rubrique Volontés']], 230],
      ['h2', '5.8 Mesures, contacts, médecins, assurances'],
      [
        'bullets',
        [
          '**Mesures** : groupe sanguin, poids, taille.',
          '**Personnes à prévenir** et **personne de confiance** : nom, lien, téléphone.',
          '**Médecin traitant** et **médecins spécialistes**.',
          '**Assurances** : nom, numéro de police, type (hospitalisation, rapatriement…).',
          '**Remarque** : une courte information utile, de préférence en anglais.',
        ],
      ],
      ['fig', [['13-contacts', 'Les personnes à prévenir']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '6. Médicaments'],
      [
        'p',
        'Tapez le nom que vous connaissez (le nom sur la boîte, par exemple Sintrom) : QREDO le reconnaît grâce à la **base officielle belge des médicaments (SAM)** et affiche la **molécule** en dessous. C’est la molécule qui va dans le QR code, comprise par tous les médecins.',
      ],
      [
        'bullets',
        [
          'Sur téléphone, le bouton **📷 Scanner la boîte** lit le **code-barres de la boîte** ; si le code n’est pas reconnu, QREDO lit le nom imprimé.',
          'Indiquez la **dose** (par exemple 5 mg).',
          'Un **avis d’interactions** signale les associations de médicaments à surveiller : parlez-en à votre médecin ou à votre pharmacien.',
        ],
      ],
      [
        'fig',
        [
          ['09-medicaments', 'Les médicaments et leur molécule'],
          ['10-interactions', 'L’avis d’interactions'],
        ],
        200,
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '7. Documents médicaux (photos)'],
      [
        'p',
        'Gardez dans QREDO les photos de vos **radiographies, ECG, analyses, comptes rendus**… Elles restent sur votre téléphone et dans votre sauvegarde ; elles **ne vont pas** dans le QR code.',
      ],
      [
        'steps',
        [
          'Rubrique **📁 Mes documents médicaux** → **📷 Photographier un document** (ou **🖼️ Importer une image**).',
          'Prenez la photo : QREDO **propose un cadre** vert autour du document. Déplacez les 4 coins du doigt si besoin, puis **✓ Valider le cadrage** : l’image est redressée et recadrée. (**◐ Contraste renforcé** aide pour les radios.)',
          'Choisissez le **type** (radiographie, ECG…), la **date** et une **note** facultative, puis **✓ Enregistrer**.',
          'Touchez une vignette pour voir le document en **plein écran** (double appui pour zoomer).',
        ],
      ],
      [
        'fig',
        [
          ['14-cadrage', 'Le cadre proposé, ajustable au doigt'],
          ['15-fiche-document', 'Type, date et note du document'],
        ],
        200,
      ],
      ['fig', [['16-documents', 'Les documents enregistrés']], 230],
      [
        'callout',
        'conseil',
        ['Photographiez le cliché sur une **surface claire** (ou contre une fenêtre), bien à plat, sans reflet.'],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '8. Votre QR code vital'],
      [
        'p',
        'Le QR code se met à jour **tout seul** à chaque modification. La jauge indique sa taille : jusqu’à **900 octets**, il se lit facilement sur un écran de téléphone.',
      ],
      [
        'bullets',
        [
          '**🔍 Afficher en grand** : le QR code en plein écran, à montrer à un soignant.',
          '**Voir le texte encodé** : ce que lira le secouriste (en anglais médical).',
          'Si la jauge est **orange ou rouge**, raccourcissez la remarque ou retirez des informations moins vitales (assurances, mesures…).',
        ],
      ],
      [
        'fig',
        [
          ['17-qr-code', 'Le QR code et sa jauge'],
          ['18-qr-plein-ecran', 'Le QR code en plein écran'],
        ],
        200,
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '9. Le QR code sur l’écran de verrouillage'],
      [
        'steps',
        [
          'Carte **📱 Fond d’écran de veille** : choisissez le modèle de votre téléphone (ou « Cet appareil »).',
          'Touchez **⬇️ Télécharger** : l’image est enregistrée dans votre galerie.',
          'Ouvrez **Galerie** (ou **Photos**) → l’image → menu **⋮** → **Définir comme fond d’écran** → **Écran de verrouillage**.',
          'Vérifiez : verrouillez le téléphone et scannez l’écran avec un autre téléphone.',
        ],
      ],
      ['fig', [['19-fond-ecran', 'La préparation du fond d’écran']], 230],
      [
        'callout',
        'important',
        ['Après chaque modification de votre dossier, **recommencez** ces étapes : le fond d’écran est une image, il ne se met pas à jour tout seul.'],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '10. Sauvegarder et restaurer'],
      [
        'p',
        'Votre dossier est **enregistré automatiquement** sur le téléphone. Gardez en plus un **fichier de sauvegarde** : il vous protège si vous changez de téléphone ou si les données de Chrome sont effacées.',
      ],
      ['h2', '10.1 Le fichier de sauvegarde (bouton 💾)'],
      [
        'p',
        'Touchez la **💾 disquette** en haut de l’écran. La première fois, QREDO explique comment choisir l’emplacement, puis Android ouvre sa fenêtre « Enregistrer ». Ensuite, chaque appui **réécrit le même fichier** **QREDO-sauvegarde.json**, qui contient votre fiche **et vos photos**.',
      ],
      ['fig', [['21-consigne-sauvegarde', 'La consigne avant la fenêtre d’Android']], 230],
      [
        'callout',
        'conseil',
        [
          'Si **QREDO-sauvegarde.json** existe déjà, **touchez ce fichier** dans la liste puis confirmez **Remplacer** ; sinon Android crée une copie « (1) ».',
          'Pour un **dossier QREDO** (fiche + photos en fichiers séparés), ouvrez **Documents** puis **Utiliser ce dossier**.',
        ],
      ],
      ['h2', '10.2 Restaurer'],
      [
        'p',
        'Si votre fiche est vide (nouveau téléphone, données de Chrome effacées), QREDO affiche un bandeau **« Votre fiche est vide »** : touchez **Restaurer ma sauvegarde (fichier)** et choisissez votre fichier **QREDO-sauvegarde.json**. La fiche **et les photos** reviennent.',
      ],
      [
        'fig',
        [
          ['24-fiche-vide', 'Le bandeau de restauration'],
          ['20-transferer', 'La carte « Transférer / sauvegarder »'],
        ],
        200,
      ],
      [
        'callout',
        'important',
        [
          'Dans Chrome, **« Effacer les données de navigation »** avec la case **« Cookies et données des sites »** cochée **efface aussi votre fiche QREDO**. Décochez cette case quand vous nettoyez Chrome.',
        ],
        'Ne pas effacer les données de Chrome',
      ],
      ['h2', '10.3 En quittant l’application'],
      [
        'p',
        'Si votre sauvegarde n’est pas à jour, le bouton **Retour** du téléphone vous propose **Sauvegarder et quitter**, **Quitter sans fichier** ou **Rester dans QREDO**.',
      ],
      ['fig', [['23-quitter', 'La question en quittant QREDO']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '11. Le cadenas (lecture seule)'],
      [
        'p',
        'Touchez le **cadenas 🔓** en haut de l’écran : il se ferme 🔒 et le dossier passe en **lecture seule**. Vous pouvez toujours lire, faire défiler, ouvrir les rubriques et regarder vos documents, mais rien ne peut être modifié par erreur — pratique pour montrer votre téléphone à un médecin.',
      ],
      [
        'p',
        'Si vous touchez un champ alors que le dossier est verrouillé, le cadenas **clignote** pour vous rappeler de le déverrouiller. Faire défiler la page du doigt ne déclenche jamais ce rappel.',
      ],
      ['fig', [['22-cadenas', 'Le dossier verrouillé']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '12. Carte portefeuille et partage'],
      [
        'bullets',
        [
          '**🖨️ Imprimer ma carte portefeuille** : une carte au format carte bancaire avec votre QR code, à découper et à garder dans votre portefeuille.',
          '**🤝 Offrir QREDO à un proche** : affiche le QR code de l’adresse de l’application, ou partage le lien (WhatsApp, SMS…).',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '13. Mettre à jour QREDO'],
      [
        'p',
        'QREDO **se met à jour tout seul** à chaque ouverture avec Internet. Le numéro de version est affiché tout en bas de la page ; le bouton **🔄 Mettre à jour** force la recherche d’une nouvelle version.',
      ],
      ['fig', [['25-mise-a-jour', 'Le bas de la page et le bouton « Mettre à jour »']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '14. Pour les secouristes et les soignants'],
      ['p', 'Vous trouvez un QR code « EMERGENCY MEDICAL ID » sur l’écran d’un téléphone :'],
      [
        'steps',
        [
          'Appuyez **une fois** sur le bouton latéral pour allumer l’écran : inutile de connaître le code.',
          'Visez le QR code avec l’**appareil photo** de votre téléphone : la fiche s’affiche en texte, en anglais médical, **sans Internet**.',
          'Vérifiez la ligne **UPDATED** (date et heure UTC de la dernière mise à jour).',
        ],
      ],
      [
        'table',
        ['Ligne', 'Signification'],
        [
          ['NAME / SEX / DOB / ADDRESS', 'Nom (NOM en majuscules), sexe, date de naissance et âge, adresse'],
          ['ALLERGY', 'Allergies et gravité (SEVERE, MODERATE, MILD) ; NONE KNOWN = aucune connue'],
          ['IMPLANT / DIRECTIVE', 'Implants et appareillages ; directives anticipées, refus de transfusion, DNR'],
          ['CONDITION / DISABILITY', 'Maladies ; handicaps'],
          ['RARE DISEASE', 'Maladie rare ; (ORPHA:558) = code Orphanet, fiche sur www.orpha.net'],
          ['PREGNANCY', 'Grossesse en cours'],
          ['SURGERY / HOSPITALIZATION', 'Opérations (année) ; dernière hospitalisation'],
          ['MEDS / VACCINE', 'Médicaments (molécule, dose) ; vaccins'],
          ['BLOOD / WEIGHT / HEIGHT', 'Groupe sanguin, poids, taille'],
          ['CONTACT / TRUSTED PERSON', 'Personnes à prévenir ; personne de confiance'],
          ['GP / SPECIALIST / INSURANCE', 'Médecin traitant ; spécialistes ; assurances'],
          ['LANG / NOTE / UPDATED', 'Langues parlées, remarque, date de mise à jour (UTC)'],
        ],
        [3300, 6338],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '15. Questions fréquentes'],
      ['h2', 'Mes données sont-elles envoyées sur Internet ?'],
      [
        'p',
        'Non. Elles restent dans votre téléphone. Seules l’heure exacte et les listes publiques (médicaments, maladies rares) sont téléchargées, sans aucune donnée personnelle.',
      ],
      ['h2', 'Est-ce payant ? Faut-il un compte ?'],
      ['p', 'Non et non. QREDO est gratuit et ne demande aucune inscription.'],
      ['h2', 'Que se passe-t-il si je perds ou change de téléphone ?'],
      [
        'p',
        'Installez QREDO sur le nouveau téléphone, puis restaurez votre **fichier de sauvegarde** (chapitre 10) : la fiche et les photos reviennent. Gardez une copie de ce fichier en lieu sûr (ordinateur, clé USB).',
      ],
      ['h2', 'Ma fiche est vide alors que je l’avais remplie'],
      [
        'p',
        'Le plus souvent, les données de Chrome ont été effacées. Touchez **Restaurer ma sauvegarde (fichier)** dans le bandeau « Votre fiche est vide » et choisissez **QREDO-sauvegarde.json** (s’il existe une copie « (1) », prenez la plus récente).',
      ],
      ['h2', 'Pourquoi l’heure est-elle indiquée en « UTC » ?'],
      [
        'p',
        'L’heure UTC (heure universelle) est la même partout dans le monde : un secouriste à l’étranger sait exactement quand votre dossier a été mis à jour. L’écran vous montre aussi l’heure locale.',
      ],
      ['h2', 'QREDO fonctionne-t-il sans Internet ?'],
      ['p', 'Oui, une fois installé. Et le QR code du fond d’écran est une simple image : il se lit toujours, même en mode avion.'],
    ],
  ],
};
