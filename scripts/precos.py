#!/usr/bin/env python3
"""Acrescenta as cotações de um dia à série histórica.

Uso: python3 scripts/precos.py precos_dia.json

Entrada: {"data": "AAAA-MM-DD", "valores": {"NVDA": {"c": 129.86, "v": -0.77}, ...}}
  data = dia do pregão a que os números se referem (não o dia em que foram lidos)
  Um valor pode trazer "d": "AAAA-MM-DD" quando o dado dele é de outro dia (ex.: ação com o
  fechamento de ontem lida junto com câmbio de hoje); nesse caso ele é gravado naquele dia.
  c = fechamento (ou último preço, em câmbio, ouro e cripto), v = variação percentual do dia
Os ids têm que existir em data/ativos.json. Valores do mesmo dia são substituídos.
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ARQ = RAIZ / "data" / "precos.json"


def erro(msg):
    print("ERRO: " + msg)
    sys.exit(1)


def main():
    if len(sys.argv) != 2:
        erro("uso: python3 scripts/precos.py precos_dia.json")
    ent = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    dia = ent.get("data", "")
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", dia):
        erro("data tem que ser AAAA-MM-DD")
    ids = {a["id"] for a in json.loads((RAIZ / "data" / "ativos.json").read_text(encoding="utf-8"))["ativos"]}
    valores = ent.get("valores") or {}
    if not valores:
        erro("sem valores")
    limpo = {}
    for k, v in valores.items():
        if k not in ids:
            erro("id desconhecido (confira data/ativos.json): " + k)
        if not isinstance(v.get("c"), (int, float)) or v["c"] <= 0:
            erro("fechamento inválido em " + k)
        reg = {"c": round(float(v["c"]), 4)}
        if isinstance(v.get("v"), (int, float)):
            reg["v"] = round(float(v["v"]), 2)
        d = v.get("d") or dia
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", str(d)):
            erro("d inválido em " + k)
        limpo.setdefault(d, {})[k] = reg
    doc = json.loads(ARQ.read_text(encoding="utf-8")) if ARQ.exists() else {"series": {}}
    for d, regs in limpo.items():
        doc["series"].setdefault(d, {}).update(regs)
    doc["series"] = dict(sorted(doc["series"].items()))
    ARQ.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    gravados = {k for regs in limpo.values() for k in regs}
    faltam = sorted(ids - gravados)
    print("OK: %d cotações gravadas em %s. Sem valor nesta leitura: %s" % (len(gravados), ", ".join(sorted(limpo)), ", ".join(faltam) or "nenhum"))


if __name__ == "__main__":
    main()
