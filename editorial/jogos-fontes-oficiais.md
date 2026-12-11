# Complemento do roteiro: critérios de jogos, calendário de lançamentos e estúdios acompanhados

Vale como parte das instruções do briefing. Fonte: só o catálogo do coletor (ver
`regra-de-fontes.md`). Nenhuma página da Steam, do SteamDB, de estúdio ou de rede social é
consultada pelo agente: só o que o coletor já baixou.

## Estúdios e publishers que o Z acompanha

Prioridade (qualquer anúncio, data, adiamento ou jogo novo destes que apareça no catálogo vira
candidata com nota alta):
Valve (Deadlock, qualquer jogo novo ou continuação, mudanças na Steam), FromSoftware, Kojima Productions, Team Cherry, Sandfall Interactive (Clair Obscur: Expedition 33), Digital Extremes (Warframe; Soulframe), Red Hook Studios (Darkest Dungeon), Motion Twin (Dead Cells), id Software e Bethesda, Klei (Oxygen Not Included), Krafton e Unknown Worlds (Subnautica), Rockstar e Take-Two, CD Projekt Red (The Witcher 4, novidades de Cyberpunk e a DLC nova de The Witcher 3 que o Z ouviu estar prevista para 2027: só vale se o catálogo trouxer).

Grandes guarda-chuvas: Xbox (Xbox Game Studios, Bethesda, Activision, Blizzard), PlayStation Studios, Nintendo, EA, Ubisoft, Square Enix, Capcom, Bandai Namco, Sega/Atlus, Warner Bros. Games, Konami, Koei Tecmo, Paradox, Embracer, NetEase, Level Infinite, 2K.

Médias e independentes: Gearbox Publishing, Devolver Digital, Annapurna Interactive, Kepler Interactive, Team17, Raw Fury, tinyBuild, Hooded Horse, Focus Entertainment, 11 bit studios, Coffee Stain, Playstack, Humble Games, Supergiant, Re-Logic.

A lista cresce com o tempo: quando o Z citar um estúdio novo, ele entra aqui. Estúdio da lista
sem nada no catálogo na janela entra na linha "Sem novidades" e, se a ausência de fonte for o
motivo, o rodapé diz.

## Como escolher notícias de jogos no catálogo

Ler todos os itens do tema jogos e comparar. Candidatas de nota alta: estúdios acima, motores,
C e C#, Steam e outras plataformas, regulação no Brasil e nos EUA, negócios da indústria,
anúncios, datas, adiamentos, testes abertos, alfas, betas e inscrições (diga como participar,
até quando e por onde, se o texto coletado disser).

## Jogos como serviço: só o que é grande

Para jogos em operação contínua (Warframe, Deadlock, Path of Exile, Helldivers e parecidos), o Z
NÃO quer cada patch. Entra: expansão ou atualização grande com nome próprio, personagem/classe
novo, campanha ou jornada nova, mudança de sistema importante, evento anual, anúncio de data,
teste aberto, mudança de modelo de negócio. Não entra: hotfix, patch de balanceamento, correção
de bugs, promoção de loja, concurso de comunidade, mercadoria. Na dúvida, vai para "Mais
manchetes", não para destaque.

## Seção "lancamentos" no dashboard (só na edição da manhã)

Montada só com as datas e os jogos que os textos coletados trouxeram. Além da `agenda` da seção
Jogos (próximos 14 dias, cada linha com a origem da data, que é o veículo do catálogo), grave uma
seção com id "lancamentos", name "Lançamentos", title "Lançamentos e mais aguardados", com estes
itens fixos, sempre com `"atualiza": true` e `pub` igual a HOJE:
1. "Grandes lançamentos (AAA e AA)": `s` com os 2 ou 3 mais próximos; `d` com uma linha por jogo (data, nome, plataformas, gênero, de onde veio a data).
2. "Indies mais aguardados": mesmo formato.
3. "Por gênero": `d` com uma linha por gênero (ação, RPG, estratégia, simulação, roguelike, terror, aventura, plataforma, tiro, corrida/esporte, outros) listando os jogos dos itens 1 e 2 com a data.
4. "Mais desejados sem data": jogos aguardados que o catálogo cita sem data, e o que se sabe.
5. "Estúdios que você acompanha": `d` com uma linha por estúdio da lista de prioridade que teve novidade na janela; os demais numa linha "Sem novidades: ...".
Em `src`, ponha os textos coletados usados, com a marca "primária" quando forem do próprio
estúdio, da loja ou da plataforma. O que o catálogo não informa (seguidores, número de wishlists,
porte, gênero) fica em branco e vai em `gap`; não se completa por pesquisa.

## Calendário de lançamentos permanente (`data/lancamentos.json`)

Toda data de lançamento que aparecer em qualquer texto coletado, por mais distante que seja
(inclusive só o mês, o trimestre ou o ano), é gravada, e também os jogos aguardados que ainda
não têm data. Em toda edição, monte `lancamentos_entrada.json` no formato descrito em
`scripts/lancamentos.py` e rode `python3 scripts/lancamentos.py /caminho/lancamentos_entrada.json`
antes do commit. Inclua: qualquer data anunciada, adiada ou antecipada vista na janela;
`confirmada: true` só quando o texto lido for de fonte oficial ou da loja; `porte` e `genero`
só quando o texto disser; `acompanhado: true` para estúdio da lista de prioridade. Se uma data
mudou, mande o jogo de novo com a data nova: o script guarda a antiga no histórico. Não apague
jogos do arquivo.
