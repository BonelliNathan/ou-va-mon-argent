"""Votes de l'Assemblée sur les budgets de l'État (projets de loi de finances), nom par nom.

Source : open data de l'Assemblée nationale (scrutins de la XVIIe législature, acteurs et organes AMO30),
déjà téléchargés par build_deputes.py dans data/raw/deputes/. Aucun chiffre saisi à la main.

Retenus : les scrutins sur la première partie ou sur l'ensemble d'un projet de loi de finances initial
(« projet de loi de finances pour AAAA »), hors fin de gestion et loi spéciale.
Pour chaque année, le JSON dit aussi combien de scrutins portent sur l'ensemble du texte.
"""
import json, pathlib, re, sys, zipfile

R = pathlib.Path(__file__).resolve().parents[2]
RAW = R / 'data/raw/deputes'
OUT = R / 'app/src/data/votes-budget.json'
URL_SCRUTIN = 'https://www.assemblee-nationale.fr/dyn/17/scrutins/{}'
ALPHA = {}  # clé de tri officielle de l'Assemblée (nom sans particule), par acteur
POSITIONS = {'pours': 'pour', 'contres': 'contre', 'abstentions': 'abstention', 'nonVotants': 'non_votant'}


def liste(x):
    if not x:
        return []
    v = x.get('votant') if isinstance(x, dict) else None
    if v is None:
        return []
    return v if isinstance(v, list) else [v]


def lire_zip(nom, prefixe):
    z = zipfile.ZipFile(RAW / nom)
    for n in z.namelist():
        if n.startswith(prefixe) and n.endswith('.json'):
            yield n, json.loads(z.read(n))


def portee(titre):
    """Renvoie (année, 'ensemble' | 'premiere_partie') pour un projet de loi de finances initial, sinon None."""
    m = re.match(r"^(l'ensemble|la première partie) du projet de loi de finances pour (\d{4})", titre)
    if not m:
        return None
    return int(m.group(2)), 'ensemble' if m.group(1) == "l'ensemble" else 'premiere_partie'


def charger_noms():
    noms, groupes = {}, {}
    for _, d in lire_zip('amo30.zip', 'json/acteur/'):
        a = d['acteur']; i = a['etatCivil']['ident']
        uid = a['uid']['#text'] if isinstance(a['uid'], dict) else a['uid']
        noms[uid] = f"{i['prenom']} {i['nom']}"
        ALPHA[uid] = i['alpha']
    for _, d in lire_zip('amo30.zip', 'json/organe/'):
        o = d['organe']
        if o.get('codeType') == 'GP':
            uid = o['uid']['#text'] if isinstance(o['uid'], dict) else o['uid']
            groupes[uid] = {'code': o.get('libelleAbrev'), 'nom': o.get('libelle')}
    return noms, groupes


def votants_nominaux(s, noms, groupes):
    out = []
    for g in s['ventilationVotes']['organe']['groupes']['groupe']:
        gp = groupes[g['organeRef']]
        for cle, pos in POSITIONS.items():
            for v in liste(g['vote']['decompteNominatif'].get(cle)):
                out.append({'nom': noms[v['acteurRef']], 'id': v['acteurRef'], 'groupe': gp['code'], 'position': pos,
                            'delegation': v.get('parDelegation') == 'true'})
    return out


def mises_au_point(s, noms):
    out = []
    for cle, pos in POSITIONS.items():
        bloc = (s.get('miseAuPoint') or {}).get(cle)
        blocs = bloc if isinstance(bloc, list) else [bloc]
        for b in blocs:
            for v in liste(b):
                out.append({'nom': noms[v['acteurRef']], 'id': v['acteurRef'], 'position_souhaitee': pos})
    return out


def verifier(sc):
    d = sc['decompte']
    for pos in ('pour', 'contre', 'abstention'):
        n = sum(1 for v in sc['votants'] if v['position'] == pos)
        if n != d[pos]:
            sys.exit(f"invariant : scrutin {sc['numero']}, {pos} = {d[pos]} au décompte, {n} noms")
    ids = [v['id'] for v in sc['votants']]
    if len(ids) != len(set(ids)):
        sys.exit(f"invariant : scrutin {sc['numero']}, un député apparaît deux fois")
    if d['pour'] + d['contre'] + d['abstention'] != sc['votants_total']:
        sys.exit(f"invariant : scrutin {sc['numero']}, pour + contre + abstention ≠ votants")


def compacter(sc):
    """Format envoyé au navigateur : noms regroupés par position, [nom, groupe], déjà triés par nom de famille."""
    noms = {pos: [[v['nom'], v['groupe']] for v in sc['votants'] if v['position'] == pos] for pos in POSITIONS.values()}
    rectifs = [[m['nom'], m['position_souhaitee']] for m in sc['mises_au_point']]
    out = {k: v for k, v in sc.items() if k not in ('votants', 'mises_au_point')}
    return {**out, 'noms': noms, 'mises_au_point': rectifs}


def main():
    noms, groupes = charger_noms()
    retenus, ensembles = [], {}
    for _, d in lire_zip('scrutins.zip', ''):
        s = d['scrutin']; p = portee(s['titre'])
        if not p:
            continue
        annee, partie = p
        ensembles.setdefault(annee, 0)
        if partie == 'ensemble':
            ensembles[annee] += 1
        sy = s['syntheseVote']; dc = sy['decompte']
        sc = {
            'numero': int(s['numero']), 'date': s['dateScrutin'], 'annee_budget': annee, 'partie': partie,
            'titre': s['titre'], 'solennel': s['typeVote']['codeTypeVote'] == 'SPS', 'adopte': s['sort']['code'] == 'adopté',
            'votants_total': int(sy['nombreVotants']),
            'decompte': {'pour': int(dc['pour']), 'contre': int(dc['contre']), 'abstention': int(dc['abstentions'])},
            'url': URL_SCRUTIN.format(s['numero']),
            'votants': sorted(votants_nominaux(s, noms, groupes), key=lambda v: (ALPHA[v['id']].casefold(), v['nom'])),
            'mises_au_point': mises_au_point(s, noms),
        }
        verifier(sc)
        retenus.append(compacter(sc))
    retenus.sort(key=lambda x: x['date'], reverse=True)
    meta = {
        'source': {'nom': 'Assemblée nationale, Open data : scrutins publics de la XVIIe législature',
                   'url': 'https://data.assemblee-nationale.fr/travaux-parlementaires/votes', 'licence': 'Licence Ouverte / Open Licence'},
        'scrutins_ensemble_par_annee': {str(k): v for k, v in sorted(ensembles.items())},
        'sieges': 577,
    }
    OUT.write_text(json.dumps({'meta': meta, 'scrutins': retenus}, ensure_ascii=False, separators=(',', ':')))
    for sc in retenus:
        print(sc['date'], sc['numero'], sc['partie'], sc['annee_budget'], sc['votants_total'], sc['decompte'], sc['mises_au_point'], sc['noms']['pour'])
    print('ensemble par année :', meta['scrutins_ensemble_par_annee'])


if __name__ == '__main__':
    main()
