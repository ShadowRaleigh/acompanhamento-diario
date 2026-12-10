#!/usr/bin/env python3
"""Grava uma edição do briefing nos arquivos por dia.

Uso: python3 scripts/gravar.py edicao.json

A edição tem: data (AAAA-MM-DD), tipo ("manha" | "noite" | "avulso"), hora, tldr (lista),
rodape, secoes (lista de {id, items, more, week}) e coletado_ate. O formato completo está em
editorial/edicao.md.
Cada item pode trazer "pub" (data de publicação da notícia). Notícia publicada no dia da
edição ou na véspera fica na edição (é a janela normal entre dois briefings) e guarda o pub.
Notícia mais antiga que isso vai para o arquivo do dia em que foi publicada, marcada com
"add" (o dia em que entrou no registro).
Item repetido (mesmo título ou mesma primeira fonte) é ignorado, a menos que traga
"atualiza": true, caso em que substitui o anterior.
"""
import datetime
import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DIAS = RAIZ / "data" / "dias"
ORDEM = ["fundo", "mundo", "brasil", "jogos", "lancamentos", "tecnologia", "tech", "ia", "financas", "portfolio", "fool", "acompanhar"]
NOMES = {"mundo": "Mundo", "brasil": "Brasil", "jogos": "Jogos", "tecnologia": "Tecnologia", "financas": "Finanças", "acompanhar": "Vale acompanhar"}
SUBS = {"jogos": ("noticias", "lancamentos", "estudios", "desenvolvimento", "plataformas"),
        "tecnologia": ("hardware", "software", "pesquisa", "ia"),
        "financas": ("portfolio", "mercado", "fool")}
DATA_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
TIPOS = ("manha", "noite", "avulso")


def erro(msg):
    print("ERRO: " + msg)
    sys.exit(1)


def norm(txt):
    txt = unicodedata.normalize("NFKD", txt or "").encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", " ", txt.lower()).strip()


def chave_url(url):
    return re.sub(r"[#?].*$", "", url or "").rstrip("/").lower()


def carregar(dia):
    arq = DIAS / (dia + ".json")
    if arq.exists():
        return json.loads(arq.read_text(encoding="utf-8"))
    return {"data": dia, "edicoes": [], "secoes": []}


def salvar(doc):
    doc["secoes"].sort(key=lambda s: ORDEM.index(s["id"]) if s["id"] in ORDEM else len(ORDEM))
    DIAS.mkdir(parents=True, exist_ok=True)
    (DIAS / (doc["data"] + ".json")).write_text(
        json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def secao(doc, modelo):
    for s in doc["secoes"]:
        if s["id"] == modelo["id"]:
            return s
    nome = modelo.get("name") or NOMES.get(modelo["id"]) or modelo["id"]
    s = {"id": modelo["id"], "name": nome, "title": modelo.get("title") or nome, "items": []}
    doc["secoes"].append(s)
    return s


def validar_item(it, onde):
    if not isinstance(it.get("t"), str) or not it["t"].strip():
        erro(onde + ": item sem título (t)")
    if not isinstance(it.get("s"), str) or not it["s"].strip():
        erro(onde + ": item sem resumo (s): " + it["t"])
    for campo in ("p", "d"):
        if campo in it and not (isinstance(it[campo], list) and all(isinstance(x, str) for x in it[campo])):
            erro(onde + ": campo " + campo + " tem que ser lista de textos: " + it["t"])
    for f in it.get("src", []):
        if not (isinstance(f, list) and len(f) >= 2 and str(f[1]).startswith(("http://", "https://"))):
            erro(onde + ": fonte inválida em " + it["t"] + ": " + json.dumps(f, ensure_ascii=False))
    if "peso" in it and it["peso"] not in (1, 2):
        erro(onde + ": peso tem que ser 1 (destaque) ou 2: " + it["t"])
    if it.get("sub") and onde in SUBS and it["sub"] not in SUBS[onde]:
        erro(onde + ": sub tem que ser um de " + ", ".join(SUBS[onde]) + ": " + it["t"])
    if onde in SUBS and not it.get("sub"):
        erro(onde + ": falta sub em " + it["t"])
    if it.get("fio") and not re.match(r"^[a-z0-9]+(-[a-z0-9]+)*$", it["fio"]):
        erro(onde + ": fio tem que ser um identificador como nvidia-10q: " + it["t"])
    if "pub" in it and not DATA_RE.match(str(it["pub"])):
        erro(onde + ": pub tem que ser AAAA-MM-DD: " + it["t"])


def main():
    if len(sys.argv) != 2:
        erro("uso: python3 scripts/gravar.py edicao.json")
    ed = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    dia = ed.get("data", "")
    tipo = ed.get("tipo", "")
    if not DATA_RE.match(dia):
        erro("data da edição tem que ser AAAA-MM-DD")
    if tipo not in TIPOS:
        erro("tipo tem que ser um de " + ", ".join(TIPOS))
    if not isinstance(ed.get("tldr"), list) or not ed["tldr"]:
        erro("tldr tem que ser uma lista com pelo menos uma linha")

    vespera = (datetime.date.fromisoformat(dia) - datetime.timedelta(days=1)).isoformat()

    def destino(pub):
        if not pub or pub >= vespera:
            return dia
        return pub

    docs = {}

    def doc_de(d):
        if d not in docs:
            docs[d] = carregar(d)
        return docs[d]

    cont = {"novos": 0, "atualizados": 0, "repetidos": 0, "outros_dias": 0, "manchetes": 0}

    for sec in ed.get("secoes", []):
        if not sec.get("id"):
            erro("seção sem id")
        for it in sec.get("items", []):
            validar_item(it, sec["id"])
            pub = it.get("pub") or dia
            if pub > dia:
                pub = dia
            alvo_dia = destino(pub)
            alvo = secao(doc_de(alvo_dia), sec)
            novo = {k: v for k, v in it.items() if k != "atualiza" and v not in (None, "", [])}
            novo["pub"] = pub
            novo["ed"] = tipo
            if alvo_dia != dia:
                novo["add"] = dia
                pass
            url0 = chave_url(it["src"][0][1]) if it.get("src") else ""
            achado = None
            for i, velho in enumerate(alvo["items"]):
                url_v = chave_url(velho["src"][0][1]) if velho.get("src") else ""
                if norm(velho["t"]) == norm(it["t"]) or (url0 and url0 == url_v):
                    achado = i
                    break
            if achado is None:
                alvo["items"].append(novo)
                cont["novos"] += 1
                cont["outros_dias"] += 1 if alvo_dia != dia else 0
            elif it.get("atualiza"):
                alvo["items"][achado] = novo
                cont["atualizados"] += 1
            else:
                cont["repetidos"] += 1

        mais = sec.get("more") or {}
        for linha in mais.get("rows", []):
            if not (isinstance(linha, list) and len(linha) >= 3 and str(linha[2]).startswith(("http://", "https://"))):
                erro(sec["id"] + ": linha de 'more' inválida: " + json.dumps(linha, ensure_ascii=False))
            pub = linha[4] if len(linha) > 4 and DATA_RE.match(str(linha[4])) else dia
            alvo = secao(doc_de(destino(pub)), sec)
            bloco = alvo.setdefault("more", {"label": "Mais manchetes (não checadas)", "rows": []})
            vistos = {chave_url(r[2]) for r in bloco["rows"]}
            vistos |= {chave_url(i["src"][0][1]) for i in alvo["items"] if i.get("src")}
            if chave_url(linha[2]) not in vistos:
                bloco["rows"].append(linha[:4])
                cont["manchetes"] += 1

        hoje = secao(doc_de(dia), sec)
        for campo in ("agenda", "radar", "week"):
            if sec.get(campo):
                hoje[campo] = sec[campo]

    hoje = doc_de(dia)
    registro = {"tipo": tipo, "hora": ed.get("hora", ""), "tldr": ed["tldr"], "rodape": ed.get("rodape", "")}
    hoje["edicoes"] = [e for e in hoje["edicoes"] if e["tipo"] != tipo] + [registro]
    hoje["edicoes"].sort(key=lambda e: TIPOS.index(e["tipo"]))

    for d in docs.values():
        d["secoes"] = [s for s in d["secoes"] if s.get("items") or s.get("more") or s.get("agenda") or s.get("radar") or s.get("week")]
        salvar(d)

    dias = sorted(p.stem for p in DIAS.glob("*.json") if DATA_RE.match(p.stem))
    (RAIZ / "data" / "index.json").write_text(
        json.dumps({"dias": dias, "atualizado": dia + " " + ed.get("hora", "")}, ensure_ascii=False) + "\n",
        encoding="utf-8")

    if ed.get("coletado_ate"):
        (RAIZ / "data" / "estado_resumo.json").write_text(
            json.dumps({"coletado_ate": ed["coletado_ate"], "edicao": dia + " " + tipo}, ensure_ascii=False) + "\n", encoding="utf-8")

    print("OK %s %s: %d itens novos, %d atualizados, %d repetidos ignorados, %d gravados em outros dias, %d manchetes. Dias tocados: %s" % (
        dia, tipo, cont["novos"], cont["atualizados"], cont["repetidos"], cont["outros_dias"], cont["manchetes"],
        ", ".join(sorted(docs))))


if __name__ == "__main__":
    main()
