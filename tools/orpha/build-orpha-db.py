#!/usr/bin/env python3
# =====================================================================
# QREDO - Liste des maladies rares (Orphanet) intégrée à l'application
# ---------------------------------------------------------------------
# Source : nomenclature officielle Orphanet (Orphadata, « product1 »),
# licence CC BY 4.0 (mention « Orphanet » obligatoire), en 7 langues :
# FR, EN, DE, NL, IT, PT, ES (traductions officielles d'Orphanet).
#
# Produit dans app/data/orpha/ :
#   orpha-<langue>.json   [[code, nom, [synonymes…]], …]  (recherche)
#   orpha-en-names.json   [[code, nom anglais], …]         (QR code)
# Seules les fiches ACTIVES sont gardées (pas les entrées inactives,
# obsolètes, historiques, dépréciées) et pas les grandes catégories
# générales (« Rare genetic disease »…).
#
# Usage :  python tools/orpha/build-orpha-db.py [--src DOSSIER] [--out DOSSIER]
# (télécharge les fichiers Orphadata s'ils ne sont pas dans --src ;
#  la nomenclature est mise à jour environ une fois par an)
# =====================================================================

import argparse
import json
import os
import urllib.request
import xml.etree.ElementTree as ET

LANGS = ['fr', 'en', 'de', 'nl', 'it', 'pt', 'es']
URL = 'https://www.orphadata.com/data/xml/{lang}_product1.xml'
# Drapeaux Orphanet (identiques dans toutes les langues) : fiche à écarter
EXCLUDED_FLAGS = {'495', '455', '459', '460', '461'}  # inactive, obsolète, dépréciée, historique, obsolète+ressources
EXCLUDED_TYPE_NAME_EN = 'Category'  # grandes catégories générales


def source_file(src, lang):
    path = os.path.join(src, f'{lang}_product1.xml')
    if not os.path.exists(path):
        os.makedirs(src, exist_ok=True)
        print(f'Téléchargement {lang}…')
        urllib.request.urlretrieve(URL.format(lang=lang), path)
    return path


def disorders(path):
    """Parcourt le XML sans tout charger en mémoire (fichiers de ~50 Mo)."""
    for _, el in ET.iterparse(path, events=('end',)):
        if el.tag != 'Disorder' or el.find('OrphaCode') is None:
            continue
        yield el
        el.clear()


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default=os.path.join(here, 'source'))
    ap.add_argument('--out', default=os.path.join(here, '..', '..', 'app', 'data', 'orpha'))
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)

    # 1) Anglais : quelles fiches garder (actives, pas des catégories) + noms pour le QR
    keep, en_names, version = set(), {}, ''
    excluded_type_ids = set()
    en_path = source_file(args.src, 'en')
    with open(en_path, encoding='utf-8') as f:
        head = f.read(400)
        if 'date="' in head:
            version = head.split('date="', 1)[1].split('"', 1)[0][:10]
    for el in disorders(en_path):
        t = el.find('DisorderType')
        if t is not None and t.findtext('Name') == EXCLUDED_TYPE_NAME_EN:
            excluded_type_ids.add(t.get('id'))
            continue
        flags = {f.get('id') for f in el.findall('DisorderFlagList/DisorderFlag')}
        if flags & EXCLUDED_FLAGS:
            continue
        code = int(el.findtext('OrphaCode'))
        keep.add(code)
        en_names[code] = (el.findtext('Name') or '').strip()

    meta = {'source': 'Orphanet (www.orpha.net) – nomenclature des maladies rares', 'licence': 'CC BY 4.0', 'version': version}

    # 2) Une liste par langue : nom officiel + synonymes, triée
    for lang in LANGS:
        items = []
        for el in disorders(source_file(args.src, lang)):
            code = int(el.findtext('OrphaCode'))
            if code not in keep:
                continue
            name = (el.findtext('Name') or '').strip()
            syns = sorted({(s.text or '').strip() for s in el.findall('SynonymList/Synonym')} - {'', name})
            items.append([code, name, syns] if syns else [code, name])
        items.sort(key=lambda x: x[1].lower())
        with open(os.path.join(args.out, f'orpha-{lang}.json'), 'w', encoding='utf-8') as f:
            json.dump({**meta, 'lang': lang, 'items': items}, f, ensure_ascii=False, separators=(',', ':'))
        print(f'{lang} : {len(items)} maladies')

    with open(os.path.join(args.out, 'orpha-en-names.json'), 'w', encoding='utf-8') as f:
        json.dump({**meta, 'names': sorted(en_names.items())}, f, ensure_ascii=False, separators=(',', ':'))
    print(f'Noms anglais (QR) : {len(en_names)}')


if __name__ == '__main__':
    main()
