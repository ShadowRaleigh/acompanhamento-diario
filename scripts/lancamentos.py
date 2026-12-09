#!/usr/bin/env python3
"""Acrescenta ou atualiza jogos no calendário de lançamentos (data/lancamentos.json).

Uso: python3 scripts/lancamentos.py entrada.json

Entrada: {"visto_em": "AAAA-MM-DD", "jogos": [{"nome": ..., "data": ..., ...}]}
  data aceita: "AAAA-MM-DD" (dia), "AAAA-MM" (mês), "AAAA-T1".."AAAA-T4" (trimestre),
  "AAAA" (ano) ou "" (sem data). Datas distantes valem: o calendário guarda qualquer ano.
  Campos opcionais: tipo ("jogo" | "atualizacao" | "evento"), plataformas (lista), estudio,
  publisher, genero, porte ("AAA" | "AA" | "indie"), confirmada (true quando a data foi
  vista em fonte oficial ou na loja), fonte ([nome, url]), acompanhado (true para estúdio
  da lista de prioridade).
O jogo é reconhecido pelo nome. Se a data mudar, a mudança entra em "historico".
Campo ausente na entrada não apaga o que já estava gravado.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ARQ = Path(__file__).resolve().parent.parent / "data" / "lancamentos.json"
DATA_RE = re.compile(r"^(\d{4}(-\d{2}(-\d{2})?|-T[1-4])?)?$")


def erro(msg):
    print("ERRO: " + msg)
    sys.exit(1)


def slug(nome):
    txt = unicodedata.normalize("NFKD", nome).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", txt).strip("-")


def main():
    if len(sys.argv) != 2:
        erro("uso: python3 scripts/lancamentos.py entrada.json")
    ent = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    visto = ent.get("visto_em", "")
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", visto):
        erro("visto_em tem que ser AAAA-MM-DD")
    doc = json.loads(ARQ.read_text(encoding="utf-8")) if ARQ.exists() else {"jogos": {}}
    novos = mudou = 0
    for j in ent.get("jogos", []):
        nome = (j.get("nome") or "").strip()
        if not nome:
            erro("jogo sem nome")
        data = j.get("data", "")
        if not DATA_RE.match(data):
            erro("data inválida em " + nome + ": " + data)
        if j.get("fonte") and not str(j["fonte"][1]).startswith(("http://", "https://")):
            erro("fonte inválida em " + nome)
        k = slug(nome)
        velho = doc["jogos"].get(k)
        if velho is None:
            reg = {"nome": nome, "data": data, "historico": [], "visto_em": visto}
            novos += 1
        else:
            reg = velho
            if "data" in j and data != velho.get("data", ""):
                reg.setdefault("historico", []).append({"em": visto, "de": velho.get("data", ""), "para": data})
                reg["data"] = data
                mudou += 1
        for campo in ("tipo", "plataformas", "estudio", "publisher", "genero", "porte", "confirmada", "fonte", "acompanhado"):
            if campo in j and j[campo] not in (None, "", []):
                reg[campo] = j[campo]
        reg["atualizado"] = visto
        doc["jogos"][k] = reg
    doc["jogos"] = dict(sorted(doc["jogos"].items(), key=lambda kv: (kv[1].get("data") or "9999", kv[0])))
    ARQ.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("OK: %d jogos novos, %d mudanças de data, %d no calendário" % (novos, mudou, len(doc["jogos"])))


if __name__ == "__main__":
    main()
