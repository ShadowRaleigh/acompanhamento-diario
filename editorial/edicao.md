# Formato da edição (o que o resumo grava e o site lê)

Uma edição é um JSON entregue a `python3 scripts/gravar.py edicao.json`.

Fonte: só o catálogo do coletor e os e-mails do Motley Fool, sem pesquisa na internet.
Leia `editorial/regra-de-fontes.md` antes de escolher os itens.

```json
{
  "data": "2026-12-11", "tipo": "manha", "hora": "09:10",
  "coletado_ate": "2026-12-11T11:52:10+00:00",
  "tldr": ["4 a 6 frases completas, as mais importantes do período, cada uma com a consequência."],
  "rodape": "Uma ou duas frases: o que ficou menos coberto e por quê.",
  "secoes": [
    {"id": "financas", "items": [ … ], "more": {"rows": [["manchete", "uma linha", "https://…", "Veículo", "2026-12-11"]]},
     "week": [["Sex 11/12", "IPCA de novembro, 9h."]]}
  ]
}
```

`tipo` é `manha`, `noite` ou `avulso`. `coletado_ate` é a "Última coleta vista" impressa por
`scripts/triagem.py`; a próxima triagem começa dali.

## Seções e subseções

| id | sub obrigatório |
|---|---|
| `mundo` | não tem |
| `brasil` | não tem |
| `jogos` | `noticias`, `lancamentos`, `estudios`, `desenvolvimento`, `plataformas` (plataformas e regulação) |
| `tecnologia` | `hardware`, `software` (software e Linux), `pesquisa`, `ia` |
| `financas` | `portfolio`, `mercado`, `fool` |
| `acompanhar` | não tem; assuntos em aberto, aparecem no painel "Em acompanhamento" |

## Item

| campo | o que é |
|---|---|
| `t` | título curto e neutro |
| `s` | uma frase com o fato e a consequência; aparece na lista |
| `sub` | subseção, quando a seção tem |
| `peso` | `1` destaque (no máximo 5 a 7 por edição), `2` o resto |
| `fio` | identificador do assunto que continua entre dias, como `nvidia-10q`; reutilize o mesmo sempre |
| `p` | parágrafos, só nas 1 ou 2 matérias de fundo da edição |
| `d` | 2 a 5 tópicos com fatos, números e divergências entre fontes |
| `why` | "Pra você": por que importa para o Z (carteira, desenvolvimento de jogos, estudos) |
| `next` | o que observar e quando |
| `gap` | o que os textos coletados não trouxeram (não se completa por pesquisa) |
| `flag` | `fonte única`, `rumor`, `não confirmado`, `opinião do Fool` |
| `src` | `[["Nome", "https://…"], ["Nome", "https://…", "primária"]]` |
| `pub` | data de publicação da notícia, AAAA-MM-DD |
| `atualiza` | `true` para substituir um item já gravado com o mesmo título ou a mesma primeira fonte |

`more.rows` são manchetes não checadas: só o título foi visto. É para onde vão os itens `[T]`
da triagem (fontes só de título, se houver) e o que não coube ler.

`week` (em `financas`) alimenta "Próximos dias": rótulo com dia da semana e DD/MM, depois o texto.

Aspas curvas “ ” dentro dos textos; todos os textos são simples, sem HTML nem markdown.
