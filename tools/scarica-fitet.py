#!/usr/bin/env python3
"""Aggiorna dati/fitet/ dalla classifica regionale FITeT (Sicilia) e rigenera js/fitet.js.

Uso:  python3 tools/scarica-fitet.py            # ultima classifica pubblicata
      python3 tools/scarica-fitet.py --tutte    # riscarica anche la scheda di chi non è cambiato

Fonte: classifiche del comitato regionale (le stesse pagine che si vedono sul portale,
https://portale.fitet.org/risultati/regioni/default_reg.asp?REG=20 > Classifiche):
la generale e anche Fuori Quadro, Provvisori e Stranieri, che hanno punti ma non
compaiono nella generale.
L'elenco regionale non riporta la società e arrotonda i punti, quindi la scheda del
singolo atleta (società e punti con i decimali) viene scaricata solo per chi è nuovo
o ha punti diversi dall'ultima volta. Gli altri restano come sono.
"""
import argparse, html, json, os, pathlib, re, subprocess, sys, time, urllib.parse, urllib.request

PORTALE = os.environ.get('FITET_PORTALE', 'https://portale.fitet.org').rstrip('/')
COMIT = 20          # Sicilia
PAUSA = 0.15        # secondi tra una scheda e l'altra, per non pesare sul portale
base = pathlib.Path(__file__).resolve().parent.parent
f_righe, f_socs = base / 'dati/fitet/righe.txt', base / 'dati/fitet/socs.json'


def scarica(percorso, **param):
    url = PORTALE + percorso + ('?' + urllib.parse.urlencode(param) if param else '')
    req = urllib.request.Request(url, headers={'X-Requested-With': 'XMLHttpRequest', 'User-Agent': 'Mozilla/5.0 (aggiornamento classifica torneo)'})
    for tentativo in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                dati = r.read()
            break
        except Exception as e:
            if tentativo == 2:
                sys.exit(f'Errore scaricando {url}: {e}')
            time.sleep(2)
    try:
        return dati.decode('utf-8')
    except UnicodeDecodeError:
        return dati.decode('cp1252')


def testo(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()


def ultima_classifica():
    h = scarica('/risultati/regioni/menu_class_reg.php', REG=COMIT)
    m = re.search(r'ID_CLASS=(\d+)[^>]*>\s*(\d\d/\d\d/\d{4})', h)
    if not m:
        sys.exit('Non trovo la classifica più recente nel menu del portale.')
    return int(m.group(1)), m.group(2)


# tipo nel file: '' generale, Q fuori quadro, P provvisori, S stranieri (parametri come sul portale)
ELENCHI = [('', 'generale', dict(TIPO=1, S=0, FQ=0)), ('Q', 'fuori quadro', dict(TIPO=0, S=0, FQ=1)),
           ('P', 'provvisori', dict(TIPO=9, S=0, FQ=1)), ('S', 'stranieri', dict(TIPO=0, S=1, FQ=0))]


def elenco(id_class, sesso, param):
    """Righe di un elenco regionale: id, nome, nato, settore, punti arrotondati, posizione, categoria."""
    atleti, pagine, p, tot = [], 1, 1, None
    while p <= pagine:
        h = scarica('/risultati/new_rank/ranking_unica_comit.php', COMIT=COMIT, SESSO=sesso, ID_CLASS=id_class,
                    ZU=1, SETT=0, page=p, G=0, V=0, **param)
        m = re.search(r'totalPages:\s*(\d+)', h)
        if m:
            pagine = int(m.group(1))
        if p == 1:
            tot = re.search(r'\(Atleti:\s*(\d+)\)', h)
            tot = int(tot.group(1)) if tot else None
            d = re.search(r' al (\d\d/\d\d/\d{4})', h)
            elenco.data = d.group(1) if d else None
        for riga in re.split(r'<tr', h, flags=re.I)[1:]:
            ida = re.search(r'getScheda\((\d+)', riga)
            if not ida:
                continue
            c = [testo(x) for x in re.findall(r'<td[^>]*>(.*?)</td>', riga, re.S | re.I)]
            if len(c) < 8:
                continue
            naz = re.sub(r'\D', '', c[5]) or re.sub(r'\D', '', c[0]) or '0'
            atleti.append({'id': ida.group(1), 'nome': c[1], 'nato': c[2], 'sett': c[3],
                           'punti': int(re.sub(r'\D', '', c[4]) or 0), 'naz': int(naz), 'cat': c[7]})
        p += 1
    if tot is not None and tot != len(atleti):
        sys.exit(f'Elenco {sesso} {param}: il portale dice {tot} atleti ma ne ho letti {len(atleti)}. Non salvo nulla.')
    return atleti


def scheda(id_class, ida):
    t = testo(scarica('/risultati/new_rank/dettaglioatleta_unica.php', ATLETA=ida, ID_CLASS=id_class, ZU=1, AVVERSARIO=0))
    soc = re.search(r"Societa' appartenenza (.*?) Regione", t)
    pt = re.search(r' punti ([\d.]+,\d+)', t)
    return (soc.group(1).strip() if soc else ''), (float(pt.group(1).replace('.', '').replace(',', '.')) if pt else None)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--tutte', action='store_true', help='riscarica la scheda di tutti gli atleti')
    ap.add_argument('--id-class', type=int, help='classifica da usare (di solito non serve)')
    a = ap.parse_args()

    id_class, data = (a.id_class, None) if a.id_class else ultima_classifica()
    print(f'Classifica {id_class}' + (f' del {data}' if data else ''))

    socs = json.loads(f_socs.read_text(encoding='utf-8')) if f_socs.exists() else []
    norm = lambda s: re.sub(r'\s+', ' ', s).strip().lower()
    soc_idx = {norm(s): i for i, s in enumerate(socs)}
    prima = {}
    if f_righe.exists():
        for r in f_righe.read_text(encoding='utf-8').split('\n'):
            if r.strip():
                c = r.split('|')
                prima[c[1]] = (float(c[6]), int(c[7]))

    righe, nuovi, cambiati, schede = [], 0, 0, 0
    for tipo, nome_el, param, sesso in [(*e, x) for e in ELENCHI for x in 'MF']:
        lista = elenco(id_class, sesso, param)
        print(f'  {nome_el} {sesso}: {len(lista)} atleti', flush=True)
        data = data or elenco.data
        for x in lista:
            vecchio = prima.get(x['id'])
            if vecchio and not a.tutte and round(vecchio[0]) == x['punti']:
                punti, si = vecchio
            else:
                soc, punti = scheda(id_class, x['id'])
                schede += 1
                if schede % 50 == 0:
                    print(f'    {schede} schede scaricate...', flush=True)
                time.sleep(PAUSA)
                if punti is None:
                    punti = float(x['punti'])
                k = norm(soc)
                if k and k not in soc_idx:
                    socs.append(soc)
                    soc_idx[k] = len(socs) - 1
                    print(f'  nuova società: {soc}')
                si = soc_idx.get(k, vecchio[1] if vecchio else 0)
                nuovi += not vecchio
                cambiati += bool(vecchio)
            righe.append(f"{sesso}{x['naz']}|{x['id']}|{x['nome']}|{x['nato']}|{x['sett']}|{x['cat']}|{punti:.2f}|{si}" + (f'|{tipo}' if tipo else ''))

    ids = [r.split('|')[1] for r in righe]
    if len(ids) != len(set(ids)):
        sys.exit('Lo stesso atleta compare in due elenchi: controlla il portale. Non salvo nulla.')
    usciti = len(set(prima) - {r.split('|')[1] for r in righe})
    f_righe.write_text('\n'.join(righe) + '\n', encoding='utf-8')
    f_socs.write_text(json.dumps(socs, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(righe)} atleti: {nuovi} nuovi, {cambiati} aggiornati, {usciti} non più in classifica ({schede} schede scaricate)')
    subprocess.run([sys.executable, str(base / 'tools/build-fitet.py')] + ([data] if data else []), check=True)


if __name__ == '__main__':
    main()
