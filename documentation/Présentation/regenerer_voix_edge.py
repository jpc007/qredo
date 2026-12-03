"""Régénère la voix off de la présentation QREDO avec la voix Microsoft « Denise » (gratuite).

Installation (une fois) :   pip install edge-tts
Lancement, depuis ce dossier :   python regenerer_voix_edge.py
Les fichiers audio/sNN.mp3 sont remplacés. La page web s'adapte toute seule à la longueur
de chaque phrase ; pour le PowerPoint, il faudrait recaler les minutages des diapositives.
Autres voix : fr-FR-HenriNeural (homme), fr-BE-CharlineNeural, fr-BE-GerardNeural (belges).
"""
import asyncio, json, pathlib
import edge_tts

VOIX = "fr-FR-DeniseNeural"
DEBIT = "-5%"
ici = pathlib.Path(__file__).parent

async def main():
    scenes = json.loads((ici / "voix_off.json").read_text(encoding="utf-8"))
    for s in scenes:
        sortie = ici / "audio" / f"{s['id']}.mp3"
        await edge_tts.Communicate(s["texte"], VOIX, rate=DEBIT).save(str(sortie))
        print("ok", sortie.name)

asyncio.run(main())
