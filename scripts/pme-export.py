#!/usr/bin/env python3
"""PME Pro -> Mahdi Repair import file.

Reads a PME Pro Firebird database (restored from the .gbk backup) and writes one JSON file that
Admin -> Import from PME Pro loads into the app. The shop data never goes into this repository:
keep the backup and the JSON file on your own computer.

  1. restore the backup:   gbak -c -user SYSDBA PME_DB.gbk pme.fdb      (Firebird 3, embedded)
  2. convert:              python3 scripts/pme-export.py pme.fdb pme-import.json
     (needs:  pip install firebird-driver)

Prices (as used in the shop):  PV1 = wholesale, PV2 = repair price,
PV3 = special price = (PV1 + PV2) / 2 (recalculated: PME has a few wrong ones), retail = PV1 + 600.
Every record gets a fixed id from its PME number, so importing a newer backup updates instead of duplicating.
"""
import json, re, sys, datetime
from collections import defaultdict
from firebird.driver import connect

RETAIL_ADD = 600.0
SKIP_NAMES = {'AVOIR', 'ANCIENT SOLD', 'SERVICE COMPTE PS4/XBOX', 'SERVICE REPARATION'}
ACCESSORY_WORDS = ('CHARGEUR', 'CABLE', 'HDMI', 'ADP', 'KITMAN', 'JEUX', 'PLAYSTAION', 'PLAYSTATION', 'ECOUTEUR', 'COQUE', 'MODEM', 'CH ')
# first word of the PME name -> part type used by the app (others keep "Other")
PART_TYPE = [('LCD', 'LCD'), ('ECRAN', 'LCD'), ('DIGITAL', 'LCD'), ('GLASS', 'LCD'), ('NAPE', 'Charging port'), ('CONNECTOR', 'Charging port'),
             ('TRESSE', 'Cables'), ('BATTERY', 'Battery'), ('BATTERIE', 'Battery'), ('CACHE', 'Back glass'), ('FRAME', 'Upper housing'),
             ('MIDDLE', 'Upper housing'), ('HOUSING', 'Upper housing'), ('CARCASE', 'Lower housing'), ('CARCASSE', 'Lower housing'),
             ('PORTE', 'SIM tray'), ('SIM', 'SIM tray'), ('EMPRINTE', 'Fingerprint sensor'), ('BUZZER', 'Speaker'), ('BUUZER', 'Speaker'),
             ('HP', 'Earpiece'), ('CAMERA', 'Rear camera'), ('IC', 'Sub board'), ('CARTE', 'Sub board'), ('FILLE', 'Sub board'),
             ('SWITCH', 'Buttons'), ('BUTTON', 'Buttons'), ('TOUCHE', 'Buttons'), ('HOME', 'Buttons'), ('MIC', 'Speaker'), ('NFC', 'Antenna')]
MODE = {'ESPECE': 'Cash', 'CHEQUE': 'Cheque', 'VIREMENT BANCAIRE': 'Transfer', 'VERSEMENT BANCAIRE': 'Transfer', 'RETRAIT BANCAIRE': 'Cash', 'A TERME': 'Credit'}
CASH_SRC = {'BL-VENTE': 'SALE', 'SITUATION-CLIENT': 'PAYMENT', 'RECEPTION-ACHAT': 'SUPPLIER', 'SITUATION-FOURNIS': 'SUPPLIER', 'CHARGES': 'EXPENSE', 'AVOIR-VENTE': 'REFUND'}


def main(fdb, out):
    con = connect(fdb, user='SYSDBA', password='x', charset='WIN1256')

    def q(sql):
        cur = con.cursor(); cur.execute(sql); cols = [d[0].lower() for d in cur.description]
        rows = [dict(zip(cols, r)) for r in cur.fetchall()]; cur.close(); return rows

    f = lambda v: round(float(v or 0), 2)
    s = lambda v: (str(v).strip() if v is not None else '')
    d = lambda v: v.isoformat() if isinstance(v, (datetime.date, datetime.datetime)) else ''
    t = lambda v: v.strftime('%H:%M:%S') if isinstance(v, datetime.time) else ''
    review = []

    # ---------------- products ----------------
    barcodes = defaultdict(list)
    for r in q('select code_barre, code_barre_syn from CODEBARRE'):
        if s(r['code_barre_syn']) and s(r['code_barre_syn']) != s(r['code_barre']):
            barcodes[s(r['code_barre'])].append(s(r['code_barre_syn']))
    P = q('select * from PRODUIT where coalesce(sup,0)=0')
    names = defaultdict(list)
    for p in P: names[s(p['produit']).upper()].append(s(p['code_barre']))
    parts, products, kinds = [], [], {}
    for p in P:
        code, name = s(p['code_barre']), s(p['produit'])
        if name.upper() in SKIP_NAMES or not code: continue
        pv1, pv2, pv3 = f(p['pv1_ht']), f(p['pv2_ht']), f(p['pv3_ht'])
        buy = f(p['pa_ht']) or f(p['pamp_ht'])
        special = round((pv1 + pv2) / 2, 2)
        o = {'id': code, 'name': name, 'qty': f(p['stock']), 'buy': buy, 'wholesale': pv1, 'repair': pv2, 'normal': round(pv1 + RETAIL_ADD, 2) if pv1 else 0,
             'special': special, 'minQty': f(p['stock_min']), 'brand': s(p['marque']), 'location': s(p['localisations']),
             'aliases': sorted(set(barcodes.get(code, []) + ([s(p['ref_produit'])] if s(p['ref_produit']) and s(p['ref_produit']) != code else []))),
             'pme': {'pv3': pv3, 'famille': s(p['famille'])}}
        up = name.upper()
        first = up.replace('-', ' ').split(' ')[0]
        if any(up.startswith(w) or (' ' + w) in (' ' + up) for w in ACCESSORY_WORDS) and first not in ('NAPE', 'TRESSE', 'LCD'):
            o['type'] = 'Accessory'; o['model'] = s(p['famille']) or 'Accessory'; products.append(o); kinds[code] = 'products'
        else:
            o['type'] = next((ty for w, ty in PART_TYPE if first == w), 'Other')
            rest = re.sub(r'^\S+(\s+(CHARGE|ARRIERE|SIM|DE CAMERA|CAMERA|LENS))?\s*', '', name, flags=re.I).strip()
            o['model'] = re.sub(r'\s*\(.*?\)\s*', ' ', rest).strip() or name
            o['quality'] = 'Original' if re.search(r'\b(ORG|ORIGINAL|SERVICE.?PACK)\b', up) else 'Copy' if re.search(r'\b(INCELL|COPY|COPIE)\b', up) else 'Third party'
            parts.append(o); kinds[code] = 'parts'
        if abs(pv3 - special) > 1: review.append({'k': 'pv3', 'sku': code, 'name': name, 'text': f'PV3 in PME was {pv3:g}, now {special:g} = (PV1 + PV2) / 2'})
        if buy > 0 and pv1 > 0 and pv1 < buy: review.append({'k': 'cost', 'sku': code, 'name': name, 'text': f'Wholesale {pv1:g} is below the buy price {buy:g}'})
        if f(p['stock']) < 0: review.append({'k': 'neg', 'sku': code, 'name': name, 'text': f'Negative stock in PME: {f(p["stock"]):g}'})
        if len(names[up]) > 1: review.append({'k': 'dup', 'sku': code, 'name': name, 'text': 'Same name as ' + ', '.join(c for c in names[up] if c != code)})
        if not buy: review.append({'k': 'nocost', 'sku': code, 'name': name, 'text': 'No buy price: profit cannot be calculated'})

    # ---------------- customers / suppliers ----------------
    cid = lambda c: 'PME-C-' + s(c)
    fid = lambda c: 'PME-F-' + s(c)
    CL = q('select * from CLIENTS')
    sales = defaultdict(float); paidAt = defaultdict(float); pays = defaultdict(float)
    B1 = q('select * from BON1')
    for b in B1:
        if b['code_client']: sales[s(b['code_client'])] += f(b['ht']) + f(b['tva']) + f(b['timbre']) - f(b['remise']); paidAt[s(b['code_client'])] += f(b['verser'])
    CC = q("select * from CARNET_C where source in ('SITUATION-CLIENT','AVOIR-VENTE')")
    for r in CC: pays[s(r['code_client'])] += f(r['versements']) - (f(r['achats']) if s(r['source']) == 'AVOIR-VENTE' else 0)
    customers = []
    for c in CL:
        code = s(c['code_client']); bal = f(c['solde'])
        if c['sup'] and abs(bal) < 0.01: continue
        # opening balance = PME balance - what the imported sales and payments give, so the app shows exactly PME's balance
        initial = round(bal - (sales[code] - paidAt[code] - pays[code]), 2)
        customers.append({'id': cid(code), 'name': s(c['client']) or code, 'phone': s(c['tel']), 'address': s(c['adresse']), 'city': s(c['commune']),
                          'wilaya': s(c['wilaya']), 'email': s(c['email']), 'activity': s(c['activite']), 'rc': s(c['num_rc']), 'nif': s(c['num_if']),
                          'nis': s(c['num_is']), 'ai': s(c['num_art']), 'rib': s(c['rib']), 'note': s(c['notes']), 'creditLimit': f(c['credit_limit']),
                          'type': 'w', 'segment': 'wholesale', 'kind': 'shop', 'status': 'active', 'initial': initial, 'pmeCode': code, 'pmeBalance': bal})
    known_c = {c['pmeCode'] for c in customers}
    FR = q('select * from FOURNIS')
    suppliers = [{'id': fid(r['code_frs']), 'name': s(r['fournis']) or s(r['code_frs']), 'phone': s(r['tel']), 'address': s(r['adresse']), 'city': s(r['commune']),
                  'wilaya': s(r['wilaya']), 'email': s(r['email']), 'activity': s(r['activite']), 'rc': s(r['num_rc']), 'nif': s(r['num_if']), 'nis': s(r['num_is']),
                  'ai': s(r['num_art']), 'rib': s(r['rib']), 'notes': s(r['notes']), 'initial': f(r['solde_ini']), 'status': 'active', 'currency': 'DA',
                  'country': 'Algeria', 'pmeCode': s(r['code_frs']), 'pmeBalance': f(r['solde'])} for r in FR if not (r['sup'] and abs(f(r['solde'])) < 0.01)]
    known_f = {x['pmeCode'] for x in suppliers}

    # ---------------- registers ----------------
    rid = lambda c: 'PME-R-' + s(c)
    RG = q('select * from CAISSE1')
    def rtype(n):
        n = n.upper(); return 'ccp' if 'CCP' in n else 'bank' if 'BANQUE' in n or 'BANK' in n else 'cash'
    registers = [{'id': rid(r['code_caisse']), 'name': s(r['libcaisse']), 'type': rtype(s(r['libcaisse'])), 'initial': 0,
                  'isDefault': 'JOURN' in s(r['libcaisse']).upper(), 'bossOnly': any(w in s(r['libcaisse']).upper() for w in ('COFFER', 'COFFRE')),
                  'defaultFor': [], 'pmeCode': s(r['code_caisse']), 'pmeBalance': f(r['solde'])} for r in RG]

    # ---------------- sales (delivery notes) ----------------
    lines = defaultdict(list)
    for l in q('select * from BON2 order by recordid'):
        sku = s(l['code_barre'])
        lines[s(l['num_bon'])].append({'sku': sku, 'name': s(l['produit']), 'qty': f(l['qte']), 'price': f(l['pv_ht']), 'cost': f(l['pa_ht']), 'col': kinds.get(sku, 'parts')})
    walk = 'Comptoir'
    deliveries = []
    for b in B1:
        no = s(b['num_bon']); cc = s(b['code_client']); total = round(f(b['ht']) + f(b['tva']) + f(b['timbre']) - f(b['remise']), 2)
        L = lines.get(no, []); mode = MODE.get(s(b['mode_rg']).upper(), 'Cash'); paid = f(b['verser'])
        deliveries.append({'no': 'PME-BL-' + no, 'date': d(b['date_bon']), 'time': t(b['heure']), 'customerId': cid(cc) if cc in known_c else None,
                           'who': next((c['name'] for c in customers if c['pmeCode'] == cc), walk) if cc else walk,
                           'subtotal': round(sum(x['qty'] * x['price'] for x in L), 2), 'discount': 0, 'total': total, 'paid': paid,
                           'method': 'Credit' if paid <= 0 < total else mode if mode != 'Credit' else 'Cash', 'seller': s(b['utilisateur']),
                           'status': 'validated', 'source': 'pme', 'pmeNo': no, 'lines': L})
    payments = [{'id': 'PME-P-' + str(r['recordid']), 'customerId': cid(r['code_client']), 'amount': round(f(r['versements']) - (f(r['achats']) if s(r['source']) == 'AVOIR-VENTE' else 0), 2),
                 'date': d(r['date_carnet']), 'ref': s(r['num_bon']) or ('PME-' + str(r['recordid'])), 'note': s(r['remarques']) or ('Credit note' if s(r['source']) == 'AVOIR-VENTE' else 'Payment (PME Pro)'),
                 'mode': MODE.get(s(r['mode_rg']).upper(), 'Cash'), 'by': 'PME Pro'} for r in CC if s(r['code_client']) in known_c]

    # ---------------- purchases ----------------
    alines = defaultdict(list)
    for l in q('select * from BON_A2 order by recordid'):
        sku = s(l['code_barre']); alines[s(l['num_bon'])].append({'sku': sku, 'name': s(l['produit']), 'qty': f(l['qte']), 'price': f(l['pa_ht']), 'col': kinds.get(sku, 'parts')})
    fname = {x['pmeCode']: x['name'] for x in suppliers}
    receivings, supplierPayments = [], []
    for b in q('select * from BON_A1'):
        no = s(b['num_bon']); fc = s(b['code_frs']); total = round(f(b['ht']) + f(b['tva']) + f(b['timbre']) - f(b['remise']), 2); paid = f(b['verser'])
        receivings.append({'no': 'PME-BR-' + no, 'date': d(b['date_bon']), 'supplierId': fid(fc) if fc in known_f else None, 'who': fname.get(fc, fc),
                           'invoiceNo': s(b['num_facture']), 'subtotal': total, 'total': total, 'paid': paid, 'method': MODE.get(s(b['mode_rg']).upper(), 'Cash'),
                           'source': 'pme', 'pmeNo': no, 'lines': alines.get(no, [])})
        if paid:
            supplierPayments.append({'id': 'rc_PME-BR-' + no, 'supplierId': fid(fc) if fc in known_f else None, 'supplierName': fname.get(fc, fc), 'date': d(b['date_bon']),
                                     'amount': paid, 'mode': MODE.get(s(b['mode_rg']).upper(), 'Cash'), 'registerId': rid(b['code_caisse']) if b['code_caisse'] else '',
                                     'ref': 'PME-BR-' + no, 'remark': 'Receiving note', 'source': 'RECEIVING'})
    for r in q("select * from CARNET_F where source='SITUATION-FOURNIS'"):
        fc = s(r['code_frs']); supplierPayments.append({'id': 'PME-SP-' + str(r['recordid']), 'supplierId': fid(fc) if fc in known_f else None, 'supplierName': fname.get(fc, fc),
                    'date': d(r['date_carnet']), 'amount': f(r['versements']), 'mode': MODE.get(s(r['mode_rg']).upper(), 'Cash'),
                    'registerId': rid(r['code_caisse']) if r['code_caisse'] else '', 'ref': s(r['num_bon']), 'remark': s(r['remarques']) or 'Payment (PME Pro)', 'source': 'PME'})
    # supplier opening balance = PME balance - imported receivings + imported payments (charges booked on suppliers included)
    owed = defaultdict(float)
    for x in receivings: owed[x['supplierId']] += x['total']
    for x in supplierPayments: owed[x['supplierId']] -= x['amount']
    for x in suppliers: x['initial'] = round(x['pmeBalance'] - owed[x['id']], 2)

    # ---------------- expenses, losses ----------------
    expenses = [{'id': 'PME-X-' + s(r['num_charge']), 'no': 'PME-EX-' + s(r['num_charge']), 'date': d(r['date_charge']), 'time': t(r['heure']),
                 'mode': MODE.get(s(r['mode_rg']).upper(), 'Cash'), 'type': s(r['type_charge']) or 'Other', 'subtype': s(r['sous_type']), 'category': '',
                 'supplier': fname.get(s(r['code_frs']), ''), 'designation': s(r['libelle']) or s(r['type_charge']), 'ht': f(r['ht']), 'tva': f(r['tva']),
                 'stamp': f(r['timbre']), 'ttc': f(r['ttc']), 'registerId': rid(r['code_caisse']) if r['code_caisse'] else '', 'adminOnly': bool(r['vis_admin']),
                 'obs': s(r['remarques']), 'by': 'PME Pro'} for r in q('select * from CHARGES')]
    pname = {p['id']: p['name'] for p in parts + products}
    losses = [{'id': 'PME-L-' + str(r['recordid']), 'no': 'PME-LS-' + s(r['num_perte']), 'date': d(r['date_perte']), 'type': s(r['type_perte']) or 'Other',
               'sku': s(r['code_barre']), 'col': kinds.get(s(r['code_barre']), 'parts'), 'name': pname.get(s(r['code_barre']), s(r['code_barre'])), 'qty': f(r['qte']),
               'unitCost': f(r['pa_ht']), 'total': round(f(r['qte']) * f(r['pa_ht']), 2), 'note': s(r['remarque']), 'by': 'PME Pro'} for r in q('select * from PERTES')]

    # ---------------- register history (exactly PME's cash book) ----------------
    cash = []
    for r in q('select * from CAISSE2 order by recordid'):
        src = s(r['source']).upper(); inn, outv = f(r['entree']), f(r['sortie']); ns = s(r['num_source'])
        if src == 'MOUVEMENT-CAISSE': ap = 'TRANSFER' if r['code_caisse1'] else 'MANUAL'
        elif src == 'SOLDE-INITIAL': ap = 'MANUAL'
        else: ap = CASH_SRC.get(src, 'MANUAL')
        ref = {'SALE': 'PME-BL-', 'SUPPLIER': 'PME-BR-' if src == 'RECEPTION-ACHAT' else ''}.get(ap, '') + ns if ap in ('SALE', 'SUPPLIER') else ('PME-EX-' + ns if ap == 'EXPENSE' else ns or src)
        cash.append({'id': 'pme_' + str(r['recordid']), 'registerId': rid(r['code_caisse']), 'date': d(r['date_caisse']), 'time': t(r['heure']),
                     'kind': 'in' if inn >= outv else 'out', 'amount': abs(inn - outv), 'source': ap, 'ref': ref, 'mode': MODE.get(s(r['mode_rg']).upper(), 'Cash'),
                     'remark': 'Opening balance' if src == 'SOLDE-INITIAL' else s(r['remarque']), 'by': 'PME Pro', 'byName': s(r['utilisateur'])})

    out_d = {'format': 'mahdi-repair/pme-import', 'version': 1, 'createdAt': datetime.datetime.now().isoformat(timespec='seconds'),
             'rules': {'wholesale': 'PV1', 'repair': 'PV2', 'special': '(PV1+PV2)/2', 'retail': f'PV1+{RETAIL_ADD:g}'},
             'parts': parts, 'products': products, 'customers': customers, 'suppliers': suppliers, 'registers': registers, 'deliveries': deliveries,
             'payments': payments, 'receivings': receivings, 'supplierPayments': supplierPayments, 'expenses': expenses, 'losses': losses,
             'cashEntries': cash, 'review': review}
    with open(out, 'w', encoding='utf-8') as fh: json.dump(out_d, fh, ensure_ascii=False, separators=(',', ':'))
    for k, v in out_d.items():
        if isinstance(v, list): print(f'{k:17} {len(v)}')
    con.close()


if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
