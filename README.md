# Telegram Bot de Voos

Bot pessoal de Telegram para monitorar tarifas de passagens com:

- NestJS
- TypeORM
- PostgreSQL
- Telegram Bot API
- Amadeus Flight Offers Search

O projeto foi pensado para uso individual. Ele permite criar rotas monitoradas, consultar o menor valor encontrado e receber alertas automáticos quando o preco cair ou ficar abaixo do teto definido.

## O que ele faz

- Responde comandos pelo Telegram
- Salva rotas monitoradas no Postgres
- Consulta tarifas em lote com agendamento
- Guarda um historico das consultas
- Restringe o uso a um unico usuario
- Aceita aliases como `manaus`, `floripa` e codigos IATA como `MAO`, `FLN`, `GRU`

## Requisitos

- Node.js 14.21+
- Docker e Docker Compose para o Postgres local
- Um bot criado no BotFather
- Uma conta Amadeus Self-Service com `client_id` e `client_secret`

## Subindo localmente

1. Copie `.env.example` para `.env`.
2. Preencha `TELEGRAM_BOT_TOKEN`, `AMADEUS_CLIENT_ID` e `AMADEUS_CLIENT_SECRET`.
3. Ajuste `DEFAULT_ORIGIN_IATA` para o aeroporto de origem que voce mais usa.
4. Suba o Postgres:

```bash
docker compose up -d
```

5. Rode as migracoes:

```bash
npm run migration:run
```

6. Inicie a aplicacao:

```bash
npm run start:dev
```

7. Abra o bot no Telegram e envie `/start`.

Se `TELEGRAM_ALLOWED_USER_ID` estiver vazio e `ALLOW_OWNER_BOOTSTRAP=true`, o primeiro usuario que falar com o bot vira o dono automaticamente.

## Comandos do bot

- `/start` mostra as instrucoes e registra o dono no modo bootstrap
- `/help` mostra a lista de comandos
- `/watch <destino> <data-ida YYYY-MM-DD> [preco-max]`
- `/watchround <destino> <data-ida YYYY-MM-DD> <data-volta YYYY-MM-DD> [preco-max]`
- `/watchfrom <origem> <destino> <data-ida YYYY-MM-DD> [preco-max]`
- `/watchroundfrom <origem> <destino> <data-ida YYYY-MM-DD> <data-volta YYYY-MM-DD> [preco-max]`
- `/quote <origem> <destino> <data-ida YYYY-MM-DD> [data-volta YYYY-MM-DD]`
- `/list` lista as rotas monitoradas
- `/check <id|all>` executa consulta manual
- `/pause <id>` pausa um monitoramento
- `/resume <id>` reativa um monitoramento
- `/remove <id>` remove um monitoramento

## Exemplos para o seu caso

Com `DEFAULT_ORIGIN_IATA=GRU`:

```text
/watch manaus 2026-06-25 1600
/watchround floripa 2026-07-10 2026-07-17 1200
/list
/check all
```

Com origem explicita:

```text
/watchfrom VCP MAO 2026-06-25 1600
/watchroundfrom CGH FLN 2026-07-10 2026-07-17 1200
```

## Como funcionam os alertas

- O job agendado roda conforme `FARE_CHECK_CRON`
- Se o preco cair em relacao a ultima consulta, o bot avisa
- Se existir `preco-max` e a tarifa ficar igual ou abaixo dele, o bot avisa
- O historico fica salvo na tabela `fare_snapshots`

## Observacoes importantes

- A Amadeus exige datas concretas para a busca de ofertas ao vivo. Por isso os comandos pedem data de ida e, opcionalmente, data de volta.
- O ambiente `test` da Amadeus nao representa todo o inventario real de cias aereas. Alguns resultados podem diferir do ambiente de producao.
- Para uso serio em producao, vale registrar um `TELEGRAM_ALLOWED_USER_ID` fixo e desabilitar o bootstrap automatico.
