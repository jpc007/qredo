// =====================================================================
// QREDO - Mode d'emploi : contenu NÉERLANDAIS (Nederlands, Belgique)
// ---------------------------------------------------------------------
// Mis en page par build-manual-ml.mjs (Word -> PDF). Traduction de
// content/fr.mjs (langue de référence) : EXACTEMENT la même structure.
// Blocs : ['h1', texte] ['h2', texte] ['p', texte] ['steps', [...]]
//         ['bullets', [...]] ['callout', 'important'|'conseil'|'note', [...], titre?]
//         ['fig', [[image, légende], ...], largeurPx] ['table', [entêtes], [[...]], [largeurs]]
// Texte : **gras**. Images : NN-nom (captures de la langue) ou common/xxx.
// Les noms de boutons et de rubriques sont ceux de app/js/i18n/nl.js.
// Public : patients (souvent âgés) et familles, non techniques ; soignants.
// =====================================================================

export default {
  labels: {
    important: '⚠ Belangrijk',
    conseil: '💡 Tip',
    note: 'ℹ Goed om te weten',
    toc: 'Inhoud',
    tagline: 'Mijn medisch nooddossier in één QR-code',
    manual: 'Handleiding',
    version: 'Versie {version} – {date}',
    date: 'december 2026',
    appAddress: 'Adres van de app',
    badges: 'Gratis · Zonder account · 9 talen · Uw gegevens blijven op uw toestel',
    footer: 'QREDO – Handleiding  ·  pagina ',
    closing: 'QREDO – QR Electronic Data Organiser · Oorspronkelijk idee: Dr. L. Bodson · Gratis app, proefversie',
    docTitle: 'QREDO – Handleiding',
  },
  chapters: [
    // ------------------------------------------------------------------
    [
      ['h1', '1. QREDO in het kort'],
      [
        'p',
        'QREDO brengt uw **levensbelangrijke** medische gegevens (allergieën, aandoeningen, geneesmiddelen, te verwittigen personen…) samen in één **QR-code** op het **vergrendelscherm** van uw telefoon.',
      ],
      [
        'p',
        'Bij een noodgeval leest een hulpverlener of arts die QR-code met zijn eigen telefoon, **zonder uw code te kennen** en **zonder internet**: hij weet meteen wat hij over u moet weten.',
      ],
      [
        'bullets',
        [
          '**Gratis**, zonder account, zonder reclame.',
          'Uw gegevens blijven **op uw telefoon**: er wordt niets via internet verstuurd.',
          'De app bestaat in **9 talen**; de QR-code zelf is altijd in **medisch Engels**, dat overal begrepen wordt.',
          'Werkt **zonder verbinding** zodra de app geïnstalleerd is.',
        ],
      ],
      ['fig', [['01-accueil', 'Het hoofdscherm van QREDO']], 230],
      [
        'callout',
        'note',
        [
          'QREDO is een “installeerbare” webapp: u opent ze via een icoon, net als een gewone app, maar u hoeft niets te downloaden uit een appwinkel.',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '2. QREDO installeren'],
      ['h2', '2.1 Op een Android-telefoon'],
      [
        'steps',
        [
          'Open **Chrome** en ga naar het adres **jpc007.github.io/qredo**.',
          'Tik bovenaan het scherm op de knop **📲 Installeren** (of in Chrome: menu **⋮** → **Toevoegen aan startscherm**).',
          'Bevestig met **Installeren**: het icoon **QREDO** verschijnt op het startscherm.',
          'Open QREDO voortaan **via dat icoon**: de app verschijnt dan op het volledige scherm.',
        ],
      ],
      [
        'fig',
        [
          ['common/install-dialog', 'Het installatievenster van Chrome'],
          ['common/home-icon', 'Het QREDO-icoon op het startscherm'],
        ],
        200,
      ],
      ['h2', '2.2 Op een iPhone'],
      [
        'p',
        'Open het adres in **Safari**, tik op **Deel** en dan op **Zet op beginscherm**. Er is een aparte geïllustreerde gids beschikbaar (“Installatie iPhone”).',
      ],
      [
        'callout',
        'important',
        [
          'Gebruik altijd **dezelfde app** (hetzelfde icoon, dezelfde browser): uw gegevens zijn opgeslagen in de app waarin u ze hebt ingevuld.',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '3. De weg vinden in de app'],
      ['h2', '3.1 De balk bovenaan'],
      [
        'table',
        ['Knop', 'Waarvoor hij dient'],
        [
          ['**💾 Diskette**', 'Maakt uw **back-upbestand** of werkt het bij (hoofdstuk 10).'],
          ['**🔓 / 🔒 Slotje**', 'Vergrendelt het dossier in **alleen lezen**, zodat er niets per ongeluk gewijzigd wordt (hoofdstuk 11).'],
          ['**⋮ Menu**', 'Keuze van de **taal** van de app (hoofdstuk 4).'],
        ],
        [2600, 7038],
      ],
      ['h2', '3.2 De balk “Laatst bijgewerkt”'],
      [
        'p',
        'Die toont wanneer uw dossier voor het laatst gewijzigd is, en bevestigt dat het **automatisch opgeslagen** is op het toestel. U ziet er ook of uw **back-upbestand** up-to-date is.',
      ],
      ['h2', '3.3 De inklapbare rubrieken'],
      [
        'p',
        'Elke rubriek (Identiteit, Allergieën, Geneesmiddelen…) **opent of sluit** u met een tik op de titel. Een gesloten rubriek toont een samenvatting: **✓ 3** (drie gegevens ingevuld) of **leeg**. De knoppen **Alles openen** en **Alles sluiten** werken op alle rubrieken tegelijk.',
      ],
      ['h2', '3.4 De strook met snelkoppelingen (rechterkant)'],
      [
        'p',
        'Met de kolom iconen aan de zijkant van het scherm gaat u **rechtstreeks** naar een rubriek: tik op een icoon, of **schuif met uw vinger** langs de strook — een grote ballon toont de naam van de rubriek, en u komt er terecht zodra u uw vinger loslaat.',
      ],
      ['fig', [['03-liseré', 'Met de vinger over de strook schuiven: de ballon “Geneesmiddelen”']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '4. De taal kiezen'],
      [
        'steps',
        [
          'Tik rechtsboven op het menu **⋮**.',
          'Kies uw taal: **Français, English, Deutsch, Nederlands, Italiano, Português, Español, العربية (Arabisch), 中文 (Chinees)**.',
        ],
      ],
      ['fig', [['02-menu-langue', 'Het taalmenu']], 230],
      [
        'p',
        'De **QR-code verandert niet**: hij blijft in medisch Engels, welke taal u ook kiest.',
      ],
      ['h2', '4.1 Tweede taal voor de medische namen'],
      [
        'p',
        'Staat de app in het **Arabisch, Chinees, Italiaans, Portugees of Spaans**, dan vraagt QREDO in welke taal u **uw geneesmiddelen en ziekten** kent — de taal van uw arts en uw apotheek (Frans, Nederlands, Duits of Engels). De lijsten worden dan **in beide talen** getoond.',
      ],
      [
        'fig',
        [
          ['common/ar-seconde-langue', 'De vraag naar de tweede taal (app in het Arabisch)'],
          ['common/ar-listes-bilingues', 'De lijsten in twee talen'],
        ],
        200,
      ],
      [
        'callout',
        'important',
        [
          'Alles wat u **typt** (naam, adres, contactpersonen…) moet in **Latijnse letters** geschreven zijn, zoals op uw identiteitskaart: elke hulpverlener moet de QR-code kunnen lezen. Een veld met andere letters krijgt een rode rand.',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '5. Uw dossier invullen'],
      [
        'p',
        'Vul de rubrieken in die voor u van toepassing zijn; laat de andere leeg. Alles wordt bij elke wijziging **automatisch opgeslagen**.',
      ],
      ['h2', '5.1 Identiteit en geboortedatum'],
      [
        'p',
        'De geboortedatum stelt u in met **pijltjes ▲ ▼** boven en onder de dag, de maand en het jaar:',
      ],
      [
        'bullets',
        [
          'één **tik** = één stap; **vinger ingedrukt houden** = snel doorlopen;',
          'u kunt de dag of het jaar ook **typen** (“62” wordt 1962);',
          'eenmaal ingevuld is de datum **vergrendeld** (“14 juni 1975 · 51 jaar”): tik op **✏️ Wijzigen**, pas aan, en tik dan op **✓ OK**;',
          'na een wijziging kunt u met **↶ Ongedaan maken** nog enkele seconden terugkeren naar de vorige datum.',
        ],
      ],
      [
        'fig',
        [
          ['04-identite', 'De vergrendelde geboortedatum'],
          ['05-date-fleches', 'De pijltjes na “Wijzigen”'],
        ],
        200,
      ],
      [
        'callout',
        'conseil',
        ['Glijdt uw vinger over een pijltje terwijl u door de pagina schuift, dan **verandert de datum niet**: alleen een echte tik telt.'],
      ],
      ['h2', '5.2 Allergieën'],
      [
        'p',
        'Tik op **＋ Allergie toevoegen**, kies of typ de stof, en daarna de ernst (**Ernstig**, **Matig**, **Licht**). Hebt u geen gekende allergieën, vink dan **Geen gekende allergieën** aan.',
      ],
      ['fig', [['06-allergies', 'De rubriek Allergieën']], 230],
      ['h2', '5.3 Implantaten, aandoeningen, handicap'],
      [
        'p',
        'Vink in de lijsten aan wat voor u van toepassing is; in het vak **Andere** kunt u toevoegen wat ontbreekt (gescheiden door komma’s).',
      ],
      ['fig', [['07-maladies', 'De lijst van aandoeningen']], 230],
      ['h2', '5.4 Zeldzame ziekte'],
      [
        'p',
        'Typ de eerste letters van de naam: QREDO stelt de ziekten voor uit de officiële **Orphanet**-lijst (bijna 8 000 zeldzame ziekten, **zonder verbinding**). Wordt de ziekte herkend, dan verschijnt haar **ORPHA-code** (bijvoorbeeld ORPHA:558 voor het syndroom van Marfan) en wordt die aan de QR-code toegevoegd.',
      ],
      [
        'p',
        'De link **Orphanet-fiche** opent de pagina van de ziekte op de website van Orphanet (aanpak bij noodgevallen); daarvoor is een internetverbinding nodig.',
      ],
      ['fig', [['08-maladie-rare', 'Zeldzame ziekte herkend door Orphanet']], 230],
      ['h2', '5.5 Lopende zwangerschap'],
      ['p', 'Eén vrije regel: aantal weken, uitgerekende datum, bijzondere opvolging.'],
      ['h2', '5.6 Operaties, ziekenhuisopname, vaccinaties'],
      [
        'p',
        'Voeg uw **operaties** toe (met het jaar, als u het weet), uw **laatste ziekenhuisopname** (datum, ziekenhuis, reden) en uw **vaccinaties** (datum van de laatste inenting).',
      ],
      ['fig', [['11-vaccins', 'De rubrieken, hier gesloten met hun samenvatting']], 230],
      ['h2', '5.7 Wilsverklaringen'],
      [
        'p',
        'Geef aan of u een **voorafgaande wilsverklaring** hebt (en de datum ervan), of u een **bloedtransfusie weigert**, en of u **niet gereanimeerd wilt worden (DNR)**.',
      ],
      ['fig', [['12-volontes', 'De rubriek Wilsverklaringen']], 230],
      ['h2', '5.8 Metingen, contactpersonen, artsen, verzekeringen'],
      [
        'bullets',
        [
          '**Metingen**: bloedgroep, gewicht, lengte.',
          '**Te verwittigen personen** en **vertrouwenspersoon**: naam, relatie, telefoon.',
          '**Huisarts** en **specialisten**.',
          '**Verzekeringen**: naam, polisnummer, soort (hospitalisatie, repatriëring…).',
          '**Opmerking**: een korte nuttige mededeling, liefst in het Engels.',
        ],
      ],
      ['fig', [['13-contacts', 'De te verwittigen personen']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '6. Geneesmiddelen'],
      [
        'p',
        'Typ de naam die u kent (de naam op het doosje, bijvoorbeeld Sintrom): QREDO herkent hem dankzij de **officiële Belgische geneesmiddelendatabank (SAM)** en toont eronder de **werkzame stof**. Die werkzame stof komt in de QR-code; alle artsen begrijpen ze.',
      ],
      [
        'bullets',
        [
          'Op een telefoon kunt u met de knop **📷 Doosje scannen** de **streepjescode van het doosje lezen**; wordt de code niet herkend, dan leest QREDO de gedrukte naam.',
          'Vul de **dosis** in (bijvoorbeeld 5 mg).',
          'Een **melding over wisselwerkingen** wijst op combinaties van geneesmiddelen die opvolging vragen: bespreek ze met uw arts of apotheker.',
        ],
      ],
      [
        'fig',
        [
          ['09-medicaments', 'De geneesmiddelen en hun werkzame stof'],
          ['10-interactions', 'De melding over wisselwerkingen'],
        ],
        200,
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '7. Medische documenten (foto’s)'],
      [
        'p',
        'Bewaar in QREDO de foto’s van uw **röntgenfoto’s, ECG’s, labo-uitslagen, verslagen**… Ze blijven op uw telefoon en in uw back-up; ze gaan **niet** in de QR-code.',
      ],
      [
        'steps',
        [
          'Rubriek **📁 Mijn medische documenten** → **📷 Een document fotograferen** (of **🖼️ Een afbeelding importeren**).',
          'Neem de foto: QREDO **stelt een groen kader voor** rond het document. Verplaats indien nodig de 4 hoeken met uw vinger en tik dan op **✓ Kader bevestigen**: de afbeelding wordt rechtgezet en bijgesneden. (**◐ Sterker contrast** helpt bij röntgenfoto’s.)',
          'Kies het **soort document** (röntgenfoto, ECG…), de **datum** en eventueel een **notitie**, en tik dan op **✓ Opslaan**.',
          'Tik op een miniatuur om het document op het **volledige scherm** te bekijken (dubbel tikken om in te zoomen).',
        ],
      ],
      [
        'fig',
        [
          ['14-cadrage', 'Het voorgestelde kader, aan te passen met de vinger'],
          ['15-fiche-document', 'Soort, datum en notitie van het document'],
        ],
        200,
      ],
      ['fig', [['16-documents', 'De opgeslagen documenten']], 230],
      [
        'callout',
        'conseil',
        ['Fotografeer de opname op een **lichte ondergrond** (of tegen een raam), mooi vlak en zonder weerspiegeling.'],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '8. Uw medische QR-code'],
      [
        'p',
        'De QR-code wordt bij elke wijziging **vanzelf** bijgewerkt. De meter toont de grootte: tot **900 bytes** is hij vlot leesbaar op het scherm van een telefoon.',
      ],
      [
        'bullets',
        [
          '**🔍 Groot tonen**: de QR-code op het volledige scherm, om aan een zorgverlener te tonen.',
          '**Gecodeerde tekst bekijken**: wat de hulpverlener zal lezen (in medisch Engels).',
          'Is de meter **oranje of rood**, kort dan de opmerking in of verwijder minder levensbelangrijke gegevens (verzekeringen, metingen…).',
        ],
      ],
      [
        'fig',
        [
          ['17-qr-code', 'De QR-code en de meter'],
          ['18-qr-plein-ecran', 'De QR-code op het volledige scherm'],
        ],
        200,
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '9. De QR-code op het vergrendelscherm'],
      [
        'steps',
        [
          'Kaart **📱 Achtergrond vergrendelscherm**: kies het model van uw telefoon (of “Dit toestel”).',
          'Tik op **⬇️ Downloaden**: de afbeelding wordt opgeslagen in uw galerij.',
          'Open **Galerij** (of **Foto’s**) → de afbeelding → menu **⋮** → **Instellen als achtergrond** → **Vergrendelscherm**.',
          'Controleer: vergrendel de telefoon en scan het scherm met een andere telefoon.',
        ],
      ],
      ['fig', [['19-fond-ecran', 'De achtergrond voorbereiden']], 230],
      [
        'callout',
        'important',
        ['**Herhaal** deze stappen na elke wijziging van uw dossier: de achtergrond is een afbeelding en wordt niet vanzelf bijgewerkt.'],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '10. Back-up maken en herstellen'],
      [
        'p',
        'Uw dossier wordt **automatisch opgeslagen** op de telefoon. Bewaar daarnaast ook een **back-upbestand**: dat beschermt u als u van telefoon verandert of als de gegevens van Chrome gewist worden.',
      ],
      ['h2', '10.1 Het back-upbestand (knop 💾)'],
      [
        'p',
        'Tik bovenaan het scherm op de **💾 diskette**. De eerste keer legt QREDO uit hoe u de locatie kiest; daarna opent Android zijn venster “Opslaan”. Vanaf dan **overschrijft elke tik hetzelfde bestand** **QREDO-sauvegarde.json**, dat uw dossier **en uw foto’s** bevat.',
      ],
      ['fig', [['21-consigne-sauvegarde', 'De uitleg vóór het venster van Android']], 230],
      [
        'callout',
        'conseil',
        [
          'Bestaat **QREDO-sauvegarde.json** al, **tik dan op dat bestand** in de lijst en bevestig **Vervangen**; anders maakt Android een kopie “(1)”.',
          'Voor een **QREDO-map** (dossier + foto’s als aparte bestanden): open **Documents** en tik op **Deze map gebruiken**.',
        ],
      ],
      ['h2', '10.2 Herstellen'],
      [
        'p',
        'Is uw dossier leeg (nieuwe telefoon, Chrome-gegevens gewist), dan toont QREDO een balk **“Uw dossier is leeg”**: tik op **Mijn back-up herstellen (bestand)** en kies uw bestand **QREDO-sauvegarde.json**. Het dossier **en de foto’s** komen terug.',
      ],
      [
        'fig',
        [
          ['24-fiche-vide', 'De balk om te herstellen'],
          ['20-transferer', 'De kaart “Overzetten / bewaren”'],
        ],
        200,
      ],
      [
        'callout',
        'important',
        [
          'In Chrome wist **“Browsegegevens verwijderen”** (in oudere versies: “Browsegegevens wissen”) met het vakje **“Cookies en sitegegevens”** aangevinkt **ook uw QREDO-dossier**. Vink dat vakje uit wanneer u Chrome opruimt.',
        ],
        'Wis de gegevens van Chrome niet',
      ],
      ['h2', '10.3 Bij het verlaten van de app'],
      [
        'p',
        'Is uw back-up niet up-to-date, dan stelt de knop **Terug** van de telefoon u voor: **Opslaan en verlaten**, **Verlaten zonder bestand** of **In QREDO blijven**.',
      ],
      ['fig', [['23-quitter', 'De vraag bij het verlaten van QREDO']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '11. Het slotje (alleen lezen)'],
      [
        'p',
        'Tik bovenaan het scherm op het **slotje 🔓**: het sluit 🔒 en het dossier staat in **alleen lezen**. U kunt nog altijd lezen, schuiven, de rubrieken openen en uw documenten bekijken, maar er kan niets per ongeluk gewijzigd worden — handig om uw telefoon aan een arts te tonen.',
      ],
      [
        'p',
        'Tikt u op een veld terwijl het dossier vergrendeld is, dan **knippert** het slotje om u eraan te herinneren dat u het moet ontgrendelen. Met de vinger door de pagina schuiven doet het slotje nooit knipperen.',
      ],
      ['fig', [['22-cadenas', 'Het vergrendelde dossier']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '12. Portefeuillekaart en delen'],
      [
        'bullets',
        [
          '**🖨️ Mijn portefeuillekaart afdrukken**: een kaart in bankkaartformaat met uw QR-code, om uit te knippen en in uw portefeuille te bewaren.',
          '**🤝 QREDO aan een naaste geven**: toont de QR-code met het adres van de app, of deelt de link (WhatsApp, sms…).',
        ],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '13. QREDO bijwerken'],
      [
        'p',
        'QREDO **werkt zichzelf bij** telkens u de app opent met internet. Het versienummer staat helemaal onderaan de pagina; met de knop **🔄 Bijwerken** laat u meteen naar een nieuwe versie zoeken.',
      ],
      ['fig', [['25-mise-a-jour', 'De onderkant van de pagina en de knop “Bijwerken”']], 230],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '14. Voor hulpverleners en zorgverleners'],
      ['p', 'U vindt een QR-code “EMERGENCY MEDICAL ID” op het scherm van een telefoon:'],
      [
        'steps',
        [
          'Druk **één keer** op de zijknop om het scherm aan te zetten: u hoeft de code niet te kennen.',
          'Richt de **camera** van uw telefoon op de QR-code: het dossier verschijnt als tekst, in medisch Engels, **zonder internet**.',
          'Controleer de regel **UPDATED** (datum en uur in UTC van de laatste bijwerking).',
        ],
      ],
      [
        'table',
        ['Regel', 'Betekenis'],
        [
          ['NAME / SEX / DOB / ADDRESS', 'Naam (FAMILIENAAM in hoofdletters), geslacht, geboortedatum en leeftijd, adres'],
          ['ALLERGY', 'Allergieën en ernst (SEVERE, MODERATE, MILD); NONE KNOWN = geen gekende'],
          ['IMPLANT / DIRECTIVE', 'Implantaten en toestellen; voorafgaande wilsverklaring, weigering van transfusie, DNR'],
          ['CONDITION / DISABILITY', 'Aandoeningen; handicaps'],
          ['RARE DISEASE', 'Zeldzame ziekte; (ORPHA:558) = Orphanet-code, fiche op www.orpha.net'],
          ['PREGNANCY', 'Lopende zwangerschap'],
          ['SURGERY / HOSPITALIZATION', 'Operaties (jaar); laatste ziekenhuisopname'],
          ['MEDS / VACCINE', 'Geneesmiddelen (werkzame stof, dosis); vaccinaties'],
          ['BLOOD / WEIGHT / HEIGHT', 'Bloedgroep, gewicht, lengte'],
          ['CONTACT / TRUSTED PERSON', 'Te verwittigen personen; vertrouwenspersoon'],
          ['GP / SPECIALIST / INSURANCE', 'Huisarts; specialisten; verzekeringen'],
          ['LANG / NOTE / UPDATED', 'Gesproken talen, opmerking, datum van bijwerking (UTC)'],
        ],
        [3300, 6338],
      ],
    ],
    // ------------------------------------------------------------------
    [
      ['h1', '15. Veelgestelde vragen'],
      ['h2', 'Worden mijn gegevens via internet verstuurd?'],
      [
        'p',
        'Nee. Ze blijven in uw telefoon. Alleen het juiste uur en de openbare lijsten (geneesmiddelen, zeldzame ziekten) worden gedownload, zonder enig persoonsgegeven.',
      ],
      ['h2', 'Moet ik betalen? Heb ik een account nodig?'],
      ['p', 'Nee en nee. QREDO is gratis en vraagt geen enkele registratie.'],
      ['h2', 'Wat als ik mijn telefoon verlies of een nieuwe koop?'],
      [
        'p',
        'Installeer QREDO op de nieuwe telefoon en herstel daarna uw **back-upbestand** (hoofdstuk 10): het dossier en de foto’s komen terug. Bewaar een kopie van dat bestand op een veilige plaats (computer, USB-stick).',
      ],
      ['h2', 'Mijn dossier is leeg, terwijl ik het had ingevuld'],
      [
        'p',
        'Meestal zijn de gegevens van Chrome gewist. Tik op **Mijn back-up herstellen (bestand)** in de balk “Uw dossier is leeg” en kies **QREDO-sauvegarde.json** (bestaat er een kopie “(1)”, neem dan de recentste).',
      ],
      ['h2', 'Waarom staat het uur in “UTC”?'],
      [
        'p',
        'Het UTC-uur (universele tijd) is overal ter wereld hetzelfde: een hulpverlener in het buitenland weet precies wanneer uw dossier is bijgewerkt. Het scherm toont u ook het lokale uur.',
      ],
      ['h2', 'Werkt QREDO zonder internet?'],
      ['p', 'Ja, zodra de app geïnstalleerd is. En de QR-code op de achtergrond is een gewone afbeelding: hij blijft altijd leesbaar, ook in vliegtuigmodus.'],
    ],
  ],
};
