# Complemento do roteiro: fontes oficiais, calendário de lançamentos e estúdios acompanhados

Vale como parte das instruções do briefing. Testado em 09/12/2026.

## O que abre e o que não abre

Abre:
- `https://steamdb.info/upcoming/` — próximos lançamentos com data e número de seguidores. É a melhor fonte para ordenar por interesse.
- `https://store.steampowered.com/search/results/?filter=popularcomingsoon&json=1` — "populares em breve" (só nomes).
- `https://store.steampowered.com/search/?filter=popularwishlist&os=win` — ranking dos mais desejados, com a data que a loja mostra. Costuma vir em cópia de alguns dias atrás: confira a data de captura.
- `https://store.steampowered.com/api/appdetails?appids=ID&cc=br` — nome, desenvolvedora, publisher, gêneros e data de lançamento de um jogo.
- `https://store.steampowered.com/feeds/news/app/ID` — notícias oficiais de um jogo na Steam, com data. É o canal oficial mais confiável para quase qualquer jogo de PC: use para os estúdios da lista abaixo.
- Sites oficiais: EA (`https://www.ea.com/news`), Ubisoft (`https://news.ubisoft.com/en-us/`), Square Enix (`https://press.na.square-enix.com/`), PlayStation Blog (`https://blog.playstation.com/`), Xbox Wire (`https://news.xbox.com/en-us/`), Warframe (`https://www.warframe.com/news`).
- Bluesky, pela API pública: `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=HANDLE&limit=5`. Só vale se a conta estiver ativa: confira a data do último post.

Não abre (não insista): X/Twitter, Instagram, Threads, Reddit, feeds do YouTube, `api.steampowered.com`, páginas do Mastodon (pedem JavaScript). Rockstar Newswire vem sem os posts, o site de notícias da Capcom dá erro, o blog da Devolver está desatualizado e o site da Klei não mostra datas. Para esses, ache o anúncio pela busca com recorte de data e confirme no feed de notícias do jogo na Steam, no PlayStation Blog ou no Xbox Wire. A Steam não publica o número de wishlists; o que existe é a ordem do ranking e os seguidores no SteamDB.

## Estúdios e publishers que o Z acompanha

Prioridade (qualquer anúncio, data, adiamento ou jogo novo destes vira candidata com nota alta):
Valve (Deadlock, qualquer jogo novo ou continuação, mudanças na Steam), FromSoftware, Kojima Productions, Team Cherry, Sandfall Interactive (Clair Obscur: Expedition 33), Digital Extremes (Warframe, appid 230410; Soulframe), Red Hook Studios (Darkest Dungeon), Motion Twin (Dead Cells), id Software e Bethesda, Klei (Oxygen Not Included), Krafton e Unknown Worlds (Subnautica), Rockstar e Take-Two, CD Projekt Red (The Witcher 4, novidades de Cyberpunk e a DLC nova de The Witcher 3 que o Z ouviu estar prevista para 2027: confirmar em fonte oficial).

Grandes guarda-chuvas: Xbox (Xbox Game Studios, Bethesda, Activision, Blizzard), PlayStation Studios, Nintendo, EA, Ubisoft, Square Enix, Capcom, Bandai Namco, Sega/Atlus, Warner Bros. Games, Konami, Koei Tecmo, Paradox, Embracer, NetEase, Level Infinite, 2K.

Médias e independentes: Gearbox Publishing, Devolver Digital, Annapurna Interactive, Kepler Interactive, Team17, Raw Fury, tinyBuild, Hooded Horse, Focus Entertainment, 11 bit studios, Coffee Stain, Playstack, Humble Games, Supergiant, Re-Logic.

A lista cresce com o tempo: quando o Z citar um estúdio novo, ele entra aqui.

## Batedores extras (manhã; à noite juntam com J1)

J6. Calendário oficial. Para os próximos 30 dias, até 40 lançamentos ordenados por interesse (seguidores no SteamDB ou posição no ranking), cada um com: data, plataformas, desenvolvedora, publisher, gênero principal (da ficha da Steam), porte (AAA, AA ou indie, pelo porte do estúdio e da publisher; na dúvida, diga) e a fonte que confirma a data ("Steam", "site oficial"). Data que só aparece na imprensa entra como "não confirmada". Diga também o que mudou de data desde a última edição.

J7. Estúdios acompanhados. Para cada estúdio da lista de prioridade, verifique o feed de notícias dos jogos dele na Steam, o site oficial e uma busca com recorte de data. Devolva como candidatas normais os anúncios, datas, adiamentos, atualizações grandes e jogos novos da janela. Sem novidade: "sem novidades".

## Seção "lancamentos" no dashboard (só na edição da manhã)

Além da `agenda` da seção Jogos (próximos 14 dias, cada linha com a origem da data), grave uma seção com id "lancamentos", name "Lançamentos", title "Lançamentos e mais aguardados", com estes itens fixos, sempre com `"atualiza": true` e `pub` igual a HOJE:
1. "Grandes lançamentos (AAA e AA)" — `s` com os 2 ou 3 mais próximos; `d` com uma linha por jogo: data, nome, plataformas, gênero, origem da data.
2. "Indies mais aguardados" — mesmo formato, com seguidores no SteamDB ou posição no ranking.
3. "Por gênero" — `d` com uma linha por gênero (ação, RPG, estratégia, simulação, roguelike, terror, aventura, plataforma, tiro, corrida/esporte, outros) listando os jogos dos itens 1 e 2 com a data.
4. "Mais desejados sem data" — os jogos do topo do ranking de desejados que ainda não têm data, e o que se sabe.
5. "Estúdios que você acompanha" — `d` com uma linha por estúdio da lista de prioridade que teve novidade na janela; os demais numa linha "Sem novidades: ...".
Em `src`, ponha as páginas da Steam e do SteamDB usadas, com a marca "primária".

## Jogos como serviço: só o que é grande

Para jogos em operação contínua (Warframe, Deadlock, Path of Exile, Helldivers e parecidos), o Z NÃO quer cada patch. Entra: expansão ou atualização grande com nome próprio, personagem/classe/Warframe novo, campanha ou jornada nova, mudança de sistema importante, evento anual, anúncio de data, teste aberto, mudança de modelo de negócio. Não entra: hotfix, patch de balanceamento, correção de bugs, promoção de loja, concurso de comunidade, mercadoria. Na dúvida, vai para "Mais manchetes", não para destaque.

## A Steam não basta: confira o site do estúdio

Nem tudo é publicado na Steam. Exemplo conferido em 09/12/2026: o Soulframe está em "Open Preludes" (alfa aberto) desde 06/11/2026, com cadastro e download só pelo site oficial, fora da Steam. Por isso o J7 sempre olha, para cada estúdio de prioridade, nesta ordem: (1) a página de notícias do site oficial do estúdio e de cada jogo dele, (2) o feed de notícias do jogo na Steam, (3) uma busca com recorte de data. Páginas conhecidas da Digital Extremes: `https://www.warframe.com/news`, `https://www.soulframe.com/en/news`. Quando achar a página de notícias oficial de outro estúdio da lista e ela abrir, use-a e cite-a no rodapé para entrar neste arquivo.
Testes abertos, alfas, betas e inscrições (como o do Soulframe) são candidatas de nota alta: diga como participar, até quando e por onde.

## O que a Steam entrega (só pelo WebFetch; o terminal da sessão não alcança a Steam)

- Ficha do jogo (`appdetails`): nome, tipo, desenvolvedoras, publishers, gêneros, categorias, plataformas, data de lançamento e `coming_soon`, número de recomendações, nota do Metacritic, preço, DLCs, site oficial.
- Resumo de avaliações: `https://store.steampowered.com/appreviews/ID?json=1&num_per_page=0&language=all` (nota e totais de positivas e negativas).
- Notícias do jogo: `https://store.steampowered.com/feeds/news/app/ID`.
- Listas da loja: populares em breve, mais desejados, mais vendidos, lançamentos.
- Não entrega: número de wishlists, vendas, jogadores simultâneos (isso vem do SteamDB). `api.steampowered.com` não abre.
- Atenção: as respostas da Steam podem vir em cópia de semanas atrás. Confira sempre a data de captura e não use número velho como atual.

## Calendário de lançamentos permanente (`data/lancamentos.json`)

O calendário não se limita aos próximos 30 dias. Toda data de lançamento que qualquer batedor ou checador encontrar, por mais distante que seja (inclusive só o mês, o trimestre ou o ano), é gravada, e também os jogos aguardados que ainda não têm data. O J6 continua varrendo ativamente só os próximos 30 dias; as datas distantes entram conforme aparecem nas notícias.

Em toda edição, monte `lancamentos_entrada.json` no formato descrito em `scripts/lancamentos.py` e rode `python3 scripts/lancamentos.py /caminho/lancamentos_entrada.json` antes do commit. Inclua: os lançamentos do J6; qualquer data anunciada, adiada ou antecipada vista na janela; `confirmada: true` só quando a data foi vista em fonte oficial ou na loja; `porte` e `genero` quando souber; `acompanhado: true` para estúdio da lista de prioridade. Se uma data mudou, mande o jogo de novo com a data nova: o script guarda a antiga no histórico. Não apague jogos do arquivo.
