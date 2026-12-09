# Briefing diário

Registro por dia do briefing de notícias, com calendário e série de preços. O site é o `index.html` (GitHub Pages), que lê os arquivos em `data/`.

## Arquivos
- `data/index.json`: lista dos dias que têm registro.
- `data/dias/AAAA-MM-DD.json`: um arquivo por dia, com as edições (manhã, noite) e as seções.
- `data/precos.json`: série histórica de fechamentos.
- `data/lancamentos.json`: calendário permanente de lançamentos de jogos, gravado por `scripts/lancamentos.py`.
- `data/ativos.json`: lista de ativos e qual símbolo usar em cada conector (Twelve Data ou FMP).

## Como gravar (não edite os arquivos de `data/dias` à mão)
1. Monte um `edicao.json` com `data`, `tipo` (`manha`, `noite` ou `avulso`), `hora`, `tldr`, `rodape` e `secoes`.
2. Cada item leva `pub` com a data em que a notícia foi publicada. O script grava o item no arquivo daquele dia; se for de um dia anterior, ele entra lá marcado com a data em que foi adicionado.
3. Rode `python3 scripts/gravar.py edicao.json`. Item repetido é ignorado; para substituir um item já gravado, mande `"atualiza": true`.
4. Cotações: `python3 scripts/precos.py precos_dia.json`, com `data` igual ao dia do pregão.
5. `git add -A && git commit && git push`.

Campos de um item: `t` título, `s` resumo de uma linha, `p` parágrafos (textos de fundo), `d` bullets, `why` ("Pra você"), `next` ("O que observar"), `gap` ("Não verificado"), `flag`, `src` (`[nome, url]` ou `[nome, url, "primária"]`), `pub`.
Seções (`id`): `fundo`, `mundo`, `brasil`, `jogos`, `lancamentos`, `tech`, `ia`, `portfolio`, `fool`, `acompanhar`. Uma seção pode ter `more` (`rows` de `[manchete, linha, url, veículo, pub opcional]`), `agenda`, `radar` e `week`.
