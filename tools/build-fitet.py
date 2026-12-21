#!/usr/bin/env python3
"""Rigenera js/fitet.js da dati/fitet/righe.txt e dati/fitet/socs.json.

Formato di righe.txt (una riga per atleta):
  <M|F><posizione>|<id FITeT>|<COGNOME NOME>|<gg/mm/aaaa>|<settore>|<categoria>|<punti>|<indice società in socs.json>[|<tipo>]
  tipo: vuoto = classifica generale (posizione nazionale), Q fuori quadro, P provvisori, S stranieri
  (per questi la posizione è quella nell'elenco regionale).
"""
import json, pathlib, sys
base = pathlib.Path(__file__).resolve().parent.parent
data = sys.argv[1] if len(sys.argv) > 1 else '29/11/2026'
socs = json.loads((base / 'dati/fitet/socs.json').read_text(encoding='utf-8'))
righe = (base / 'dati/fitet/righe.txt').read_text(encoding='utf-8').strip()
js = 'const FITET = ' + json.dumps({'data': data, 'zona': 'Sicilia', 'socs': socs, 'righe': righe}, ensure_ascii=False).replace('<', '\\u003c') + ';\n'
(base / 'js/fitet.js').write_text(js, encoding='utf-8')
print(f'js/fitet.js: {len(righe.splitlines())} atleti, classifica al {data}')
