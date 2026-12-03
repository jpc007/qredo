// =====================================================================
// QREDO - Mode d'emploi : contenu ANGLAIS (English, British spelling)
// ---------------------------------------------------------------------
// Mis en page par build-manual-ml.mjs (Word -> PDF). Traduction de
// content/fr.mjs (langue de référence) : EXACTEMENT la même structure.
// Blocs : ['h1', texte] ['h2', texte] ['p', texte] ['steps', [...]]
//         ['bullets', [...]] ['callout', 'important'|'conseil'|'note', [...], titre?]
//         ['fig', [[image, légende], ...], largeurPx] ['table', [entêtes], [[...]], [largeurs]]
// Texte : **gras**. Images : NN-nom (captures de la langue) ou common/xxx.
// Les noms de boutons et de rubriques sont ceux de app/js/i18n/en.js.
// Public : patients (souvent âgés) et familles, non techniques ; soignants.
// =====================================================================

export default {
  labels: {
    important: '⚠ Important',
    conseil: '💡 Tip',
    note: 'ℹ Good to know',
    toc: 'Contents',
    tagline: 'My emergency medical record in a QR code',
    manual: 'User guide',
    version: 'Version {version} – {date}',
    date: 'December 2026',
    appAddress: 'App address',
    badges: 'Free · No account · 9 languages · Your data stays on your device',
    footer: 'QREDO – User guide  ·  page ',
    closing: 'QREDO – QR Electronic Data Organiser · Original idea: Dr L. Bodson · Free app, trial version',
    docTitle: 'QREDO – User guide',
  },
  chapters: [
    // ------------------------------------------------------------------
    [
      ['h1', '1. QREDO in brief'],
      [
        'p',
        'QREDO gathers your **vital** medical information (allergies, medical conditions, medicines, emergency contacts…) into a **QR code** placed on the **lock screen** of your phone.',
      ],
      [
        'p',
        'In an emergency, a first-aider or a doctor reads this QR code with their own phone, **without knowing your PIN** and **without the Internet**: they know straight away what they need to know about you.',
      ],
      [
        'bullets',
        [
          '**Free**, with no account and no adverts.',
          'Your data stays **on your phone**: nothing is sent over the Internet.',
          'The app is available in **9 languages**; the QR code itself is always in **medical English**, understood everywhere.',
          'Works **offline** once installed.',
        ],
      ],
      ['fig', [['01-accueil', 'The main QREDO screen']], 230],
      [
        'callout',
        'note',
        [
          'QREDO is an “installable” web app: it opens from an icon like any other app, but there is nothing to download from an app store.',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '2. Installing QREDO'],
      ['h2', '2.1 On an Android phone'],
      [
        'steps',
        [
          'Open **Chrome** and go to **jpc007.github.io/qredo**.',
          'Tap the **📲 Install** button at the top of the screen (or Chrome’s **⋮** menu → **Add to Home screen**).',
          'Confirm with **Install**: the **QREDO** icon appears on your home screen.',
          'From now on, open QREDO **from this icon**: the app is shown full screen.',
        ],
      ],
      [
        'fig',
        [
          ['common/install-dialog', 'Chrome’s installation window'],
          ['common/home-icon', 'The QREDO icon on the home screen'],
        ],
        200,
      ],
      ['h2', '2.2 On an iPhone'],
      [
        'p',
        'Open the address in **Safari**, tap **Share**, then **Add to Home Screen**. A separate illustrated guide is available (“iPhone installation”).',
      ],
      [
        'callout',
        'important',
        [
          'Always use **the same app** (the same icon, the same browser): your data is stored in the one where you typed it in.',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '3. Finding your way around the app'],
      ['h2', '3.1 The top bar'],
      [
        'table',
        ['Button', 'What it is for'],
        [
          ['**💾 Floppy disk**', 'Creates or updates your **backup file** (chapter 10).'],
          ['**🔓 / 🔒 Padlock**', 'Locks the record as **read only** to avoid changes made by mistake (chapter 11).'],
          ['**⋮ Menu**', 'Choice of the app’s **language** (chapter 4).'],
        ],
        [2600, 7038],
      ],
      ['h2', '3.2 The “Last updated” banner'],
      [
        'p',
        'It shows when your record was last changed, and confirms that it is **saved automatically** on the device. It also tells you whether your **backup file** is up to date.',
      ],
      ['h2', '3.3 Sections that open and close'],
      [
        'p',
        'Each section (Identity, Allergies, Medicines…) **opens or closes** when you tap its title. When closed, it shows a summary: **✓ 3** (three items filled in) or **empty**. The **Expand all** and **Collapse all** buttons act on all the sections at once.',
      ],
      ['h2', '3.4 The shortcut strip (right-hand side)'],
      [
        'p',
        'The column of icons at the side of the screen takes you **straight** to a section: tap an icon, or **slide your finger** along the strip — a large bubble shows the name of the section, and you go there when you lift your finger.',
      ],
      ['fig', [['03-liseré', 'Sliding a finger along the strip: the “Medicines” bubble']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '4. Choosing the language'],
      [
        'steps',
        [
          'Tap the **⋮** menu at the top right.',
          'Choose your language: **Français, English, Deutsch, Nederlands, Italiano, Português, Español, العربية (Arabic), 中文 (Chinese)**.',
        ],
      ],
      ['fig', [['02-menu-langue', 'The language menu']], 230],
      [
        'p',
        'The **QR code does not change**: it stays in medical English, whichever language you choose.',
      ],
      ['h2', '4.1 Second language for medical names'],
      [
        'p',
        'If the app is in **Arabic, Chinese, Italian, Portuguese or Spanish**, QREDO asks you in which language you know **your medicines and illnesses** — the language of your doctor and your pharmacy (French, Dutch, German or English). The lists are then shown **in both languages**.',
      ],
      [
        'fig',
        [
          ['common/ar-seconde-langue', 'The second-language question (app in Arabic)'],
          ['common/ar-listes-bilingues', 'The lists in two languages'],
        ],
        200,
      ],
      [
        'callout',
        'important',
        [
          'Everything you **type** (name, address, contacts…) must be written in **Latin letters**, as on your identity card: every first-aider must be able to read the QR code. A field containing other letters is outlined in red.',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '5. Filling in your record'],
      [
        'p',
        'Fill in the sections that apply to you; leave the others empty. Everything is **saved automatically** each time you make a change.',
      ],
      ['h2', '5.1 Identity and date of birth'],
      [
        'p',
        'The date of birth is set with the **▲ ▼ arrows** above and below the day, the month and the year:',
      ],
      [
        'bullets',
        [
          'one **tap** = one step; **keeping your finger down** = fast scrolling;',
          'you can also **type** the day or the year (“62” becomes 1962);',
          'once filled in, the date is **locked** (“14 June 1975 · 51 years old”): tap **✏️ Edit**, adjust it, then tap **✓ OK**;',
          'after a change, **↶ Undo** lets you go back for a few seconds.',
        ],
      ],
      [
        'fig',
        [
          ['04-identite', 'The locked date of birth'],
          ['05-date-fleches', 'The arrows after tapping “Edit”'],
        ],
        200,
      ],
      [
        'callout',
        'conseil',
        ['If your finger slides over an arrow while you are scrolling the page, the date **does not change**: only a real tap counts.'],
      ],
      ['h2', '5.2 Allergies'],
      [
        'p',
        'Tap **＋ Add an allergy**, choose or type the substance, then how serious the reaction is (**Severe**, **Moderate**, **Mild**). If you have no known allergies, tick **No known allergies**.',
      ],
      ['fig', [['06-allergies', 'The Allergies section']], 230],
      ['h2', '5.3 Implants, medical conditions, disability'],
      [
        'p',
        'Tick what applies to you in the lists; the **Others** box lets you add anything that is missing (separated by commas).',
      ],
      ['fig', [['07-maladies', 'The list of medical conditions']], 230],
      ['h2', '5.4 Rare disease'],
      [
        'p',
        'Type the first letters of the name: QREDO suggests diseases from the official **Orphanet** list (nearly 8,000 rare diseases, **offline**). When the disease is recognised, its **ORPHA code** is shown (for example ORPHA:558 for Marfan syndrome) and it is added to the QR code.',
      ],
      [
        'p',
        'The **Orphanet page** link opens the page for the disease on the Orphanet website (emergency management); it needs an Internet connection.',
      ],
      ['fig', [['08-maladie-rare', 'A rare disease recognised by Orphanet']], 230],
      ['h2', '5.5 Current pregnancy'],
      ['p', 'One line of free text: number of weeks, due date, special follow-up.'],
      ['h2', '5.6 Operations, hospital stay, vaccinations'],
      [
        'p',
        'Add your **operations** (with the year if possible), your **last hospital stay** (date, hospital, reason) and your **vaccinations** (date of the last injection).',
      ],
      ['fig', [['11-vaccins', 'The sections, shown here closed with their summary']], 230],
      ['h2', '5.7 Wishes'],
      [
        'p',
        'Say whether you have an **advance directive** (and its date), whether you **refuse blood transfusion**, or whether you wish **not to be resuscitated (DNR)**.',
      ],
      ['fig', [['12-volontes', 'The Wishes section']], 230],
      ['h2', '5.8 Measurements, contacts, doctors, insurance'],
      [
        'bullets',
        [
          '**Measurements**: blood group, weight, height.',
          '**Emergency contacts** and **trusted person**: name, relationship, phone.',
          '**GP (family doctor)** and **specialist doctors**.',
          '**Insurance**: name, policy number, type (hospitalisation, repatriation…).',
          '**Note**: a short piece of useful information, preferably in English.',
        ],
      ],
      ['fig', [['13-contacts', 'The emergency contacts']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '6. Medicines'],
      [
        'p',
        'Type the name you know (the name on the box, for example Sintrom): QREDO recognises it thanks to the **official Belgian medicines database (SAM)** and shows the **active substance** underneath. It is the active substance that goes into the QR code, as it is understood by every doctor.',
      ],
      [
        'bullets',
        [
          'On a phone, the **📷 Scan the box** button reads the **barcode on the box**; if the code is not recognised, QREDO reads the printed name.',
          'Enter the **dose** (for example 5 mg).',
          'An **interaction warning** points out combinations of medicines that need watching: talk to your doctor or pharmacist about it.',
        ],
      ],
      [
        'fig',
        [
          ['09-medicaments', 'The medicines and their active substance'],
          ['10-interactions', 'The interaction warning'],
        ],
        200,
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '7. Medical documents (photos)'],
      [
        'p',
        'Keep photos of your **X-rays, ECGs, lab results, reports**… in QREDO. They stay on your phone and in your backup; they **do not go** into the QR code.',
      ],
      [
        'steps',
        [
          'Section **📁 My medical documents** → **📷 Photograph a document** (or **🖼️ Import an image**).',
          'Take the photo: QREDO **suggests a green frame** around the document. Move the 4 corners with your finger if needed, then tap **✓ Confirm the frame**: the image is straightened and cropped. (**◐ Stronger contrast** helps with X-rays.)',
          'Choose the **type** (X-ray, ECG…), the **date** and an optional **note**, then tap **✓ Save**.',
          'Tap a thumbnail to see the document **full screen** (double-tap to zoom).',
        ],
      ],
      [
        'fig',
        [
          ['14-cadrage', 'The suggested frame, which you can adjust with your finger'],
          ['15-fiche-document', 'Type, date and note for the document'],
        ],
        200,
      ],
      ['fig', [['16-documents', 'The saved documents']], 230],
      [
        'callout',
        'conseil',
        ['Photograph the film on a **light surface** (or against a window), nice and flat, with no reflections.'],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '8. Your medical QR code'],
      [
        'p',
        'The QR code updates **by itself** each time you make a change. The gauge shows its size: up to **900 bytes**, it is easy to read on a phone screen.',
      ],
      [
        'bullets',
        [
          '**🔍 Show full screen**: the QR code fills the screen, to show to a carer or a doctor.',
          '**See the encoded text**: what the first-aider will read (in medical English).',
          'If the gauge is **orange or red**, shorten the note or remove less vital information (insurance, measurements…).',
        ],
      ],
      [
        'fig',
        [
          ['17-qr-code', 'The QR code and its gauge'],
          ['18-qr-plein-ecran', 'The QR code full screen'],
        ],
        200,
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '9. The QR code on your lock screen'],
      [
        'steps',
        [
          '**📱 Lock screen wallpaper** card: choose your phone model (or “This device”).',
          'Tap **⬇️ Download**: the image is saved in your gallery.',
          'Open **Gallery** (or **Photos**) → the image → **⋮** menu → **Set as wallpaper** → **Lock screen**.',
          'Check it: lock the phone and scan the screen with another phone.',
        ],
      ],
      ['fig', [['19-fond-ecran', 'Preparing the wallpaper']], 230],
      [
        'callout',
        'important',
        ['After every change to your record, **repeat** these steps: the wallpaper is a picture, it does not update by itself.'],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '10. Backing up and restoring'],
      [
        'p',
        'Your record is **saved automatically** on the phone. Keep a **backup file** as well: it protects you if you change phones or if Chrome’s data is deleted.',
      ],
      ['h2', '10.1 The backup file (💾 button)'],
      [
        'p',
        'Tap the **💾 floppy disk** at the top of the screen. The first time, QREDO explains how to choose the location, then Android opens its “Save” window. After that, each tap **rewrites the same file**, **QREDO-sauvegarde.json**, which contains your record **and your photos**.',
      ],
      ['fig', [['21-consigne-sauvegarde', 'The instructions shown before the Android window']], 230],
      [
        'callout',
        'conseil',
        [
          'If **QREDO-sauvegarde.json** already exists, **tap that file** in the list and confirm **Replace**; otherwise Android creates a “(1)” copy.',
          'For a **QREDO folder** (record + photos as separate files), open **Documents**, then tap **Use this folder**.',
        ],
      ],
      ['h2', '10.2 Restoring'],
      [
        'p',
        'If your record is empty (new phone, Chrome data deleted), QREDO shows a banner, **“Your record is empty”**: tap **Restore my backup (file)** and choose your **QREDO-sauvegarde.json** file. The record **and the photos** come back.',
      ],
      [
        'fig',
        [
          ['24-fiche-vide', 'The restore banner'],
          ['20-transferer', 'The “Transfer / back up” card'],
        ],
        200,
      ],
      [
        'callout',
        'important',
        [
          'In Chrome, **“Delete browsing data”** (called “Clear browsing data” in older versions) with the **“Cookies and site data”** box ticked **also erases your QREDO record**. Untick that box when you clean up Chrome.',
        ],
        'Do not delete Chrome’s data',
      ],
      ['h2', '10.3 When leaving the app'],
      [
        'p',
        'If your backup is not up to date, the phone’s **Back** button offers you **Save and leave**, **Leave without a file** or **Stay in QREDO**.',
      ],
      ['fig', [['23-quitter', 'The question when leaving QREDO']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '11. The padlock (read only)'],
      [
        'p',
        'Tap the **padlock 🔓** at the top of the screen: it closes 🔒 and the record becomes **read only**. You can still read, scroll, open the sections and look at your documents, but nothing can be changed by mistake — handy when showing your phone to a doctor.',
      ],
      [
        'p',
        'If you tap a field while the record is locked, the padlock **flashes** to remind you to unlock it. Scrolling the page with your finger never triggers this reminder.',
      ],
      ['fig', [['22-cadenas', 'The locked record']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '12. Wallet card and sharing'],
      [
        'bullets',
        [
          '**🖨️ Print my wallet card**: a card the size of a bank card with your QR code, to cut out and keep in your wallet.',
          '**🤝 Give QREDO to a loved one**: shows the QR code of the app’s address, or shares the link (WhatsApp, SMS…).',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '13. Updating QREDO'],
      [
        'p',
        'QREDO **updates by itself** each time you open it with an Internet connection. The version number is shown at the very bottom of the page; the **🔄 Update** button makes the app look for a new version straight away.',
      ],
      ['fig', [['25-mise-a-jour', 'The bottom of the page and the “Update” button']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '14. For first-aiders and healthcare staff'],
      ['p', 'You find an “EMERGENCY MEDICAL ID” QR code on a phone screen:'],
      [
        'steps',
        [
          'Press the side button **once** to light up the screen: there is no need to know the PIN.',
          'Point the **camera** of your own phone at the QR code: the record appears as text, in medical English, **without the Internet**.',
          'Check the **UPDATED** line (UTC date and time of the last update).',
        ],
      ],
      [
        'table',
        ['Line', 'Meaning'],
        [
          ['NAME / SEX / DOB / ADDRESS', 'Name (SURNAME in capitals), sex, date of birth and age, address'],
          ['ALLERGY', 'Allergies and severity (SEVERE, MODERATE, MILD); NONE KNOWN = no known allergies'],
          ['IMPLANT / DIRECTIVE', 'Implants and devices; advance directive, refusal of transfusion, DNR'],
          ['CONDITION / DISABILITY', 'Medical conditions; disabilities'],
          ['RARE DISEASE', 'Rare disease; (ORPHA:558) = Orphanet code, details at www.orpha.net'],
          ['PREGNANCY', 'Current pregnancy'],
          ['SURGERY / HOSPITALIZATION', 'Operations (year); last hospital stay'],
          ['MEDS / VACCINE', 'Medicines (active substance, dose); vaccinations'],
          ['BLOOD / WEIGHT / HEIGHT', 'Blood group, weight, height'],
          ['CONTACT / TRUSTED PERSON', 'Emergency contacts; trusted person'],
          ['GP / SPECIALIST / INSURANCE', 'GP (family doctor); specialists; insurance'],
          ['LANG / NOTE / UPDATED', 'Languages spoken, note, date of last update (UTC)'],
        ],
        [3300, 6338],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '15. Frequently asked questions'],
      ['h2', 'Is my data sent over the Internet?'],
      [
        'p',
        'No. It stays in your phone. Only the exact time and the public lists (medicines, rare diseases) are downloaded, with no personal data at all.',
      ],
      ['h2', 'Does it cost anything? Do I need an account?'],
      ['p', 'No and no. QREDO is free and does not ask you to sign up.'],
      ['h2', 'What happens if I lose or change my phone?'],
      [
        'p',
        'Install QREDO on the new phone, then restore your **backup file** (chapter 10): the record and the photos come back. Keep a copy of this file in a safe place (computer, USB stick).',
      ],
      ['h2', 'My record is empty although I had filled it in'],
      [
        'p',
        'Most often, Chrome’s data has been deleted. Tap **Restore my backup (file)** in the “Your record is empty” banner and choose **QREDO-sauvegarde.json** (if there is a “(1)” copy, take the most recent one).',
      ],
      ['h2', 'Why is the time shown in “UTC”?'],
      [
        'p',
        'UTC (Coordinated Universal Time) is the same everywhere in the world: a first-aider abroad knows exactly when your record was updated. The screen also shows you the local time.',
      ],
      ['h2', 'Does QREDO work without the Internet?'],
      ['p', 'Yes, once it is installed. And the QR code on the wallpaper is a simple picture: it can always be read, even in aeroplane mode.'],
    ],
  ],
};
