# Diário

Site estático (GitHub Pages) com o registro diário do briefing: notícias por dia, calendário de
lançamentos de jogos e cotações.

## Como as peças se ligam

1. **Coletor** (repositório privado `dados-diarios`, GitHub Actions, 08:37 e 18:37 de Brasília):
   baixa as fontes, grava itens e textos no branch `dados` de lá e publica aqui só as cotações,
   em `data/coletor/precos/` (um JSON por dia e um CSV de histórico por ativo).
2. **Tarefa de resumo** (Claude, na nuvem, depois de cada coleta): roda `scripts/triagem.py`
   sobre o branch `dados`, lê os textos escolhidos com `scripts/ler.py`, lê os e-mails do
   Motley Fool, escreve a edição e grava com `scripts/gravar.py` em `data/dias/`. Só resumos com
   palavras próprias e links entram neste repositório; os textos coletados ficam no privado.
3. **Site** (`index.html`, `app.css`, `app.js`): lê `data/index.json`, `data/dias/*.json`,
   `data/lancamentos.json`, `data/coletor/precos/` e, se `data/config.json` tiver `planilha_id`,
   a planilha do Google com GOOGLEFINANCE para preços com atraso de até 20 minutos.

## Arquivos

- `editorial/regra-de-fontes.md`: a edição sai só do catálogo do coletor, sem pesquisa na web; como comparar todas as opções.
- `editorial/edicao.md`: formato da edição (seções, subseções, campos).
- `editorial/jogos-fontes-oficiais.md`, `editorial/brasil.md`: critérios de escolha (sem consulta a sites).
- `scripts/gravar.py`, `scripts/lancamentos.py`, `scripts/triagem.py`, `scripts/ler.py`.
- `scripts/precos.py` e `data/precos.json`, `data/ativos.json`: do protótipo anterior, sem uso
  desde que o coletor passou a gravar as cotações.

O estado de leitura (lida ou não lida) fica no navegador de cada aparelho.
