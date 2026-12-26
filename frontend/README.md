# Raiz — Front-end de Crowdfunding Comunitário (Next.js App Router)

Interface completa de uma plataforma de financiamento coletivo para projetos de bairro: lista de campanhas com progresso, detalhe com prestação de contas, doação e criação de campanha.

- **Stack:** Next.js 14 (App Router) + React 18, JavaScript/JSX, CSS global (`app/globals.css`). Sem dependências extras.
- **API:** `process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'` (veja `lib/api.js`).
- **Tema:** escuro orgânico (verde/lima), responsivo, com estados de carregando, erro, vazio e aviso de "dados de exemplo".
- **Fallback:** todas as chamadas têm timeout de 8 s. Se a API não responder, a tela continua com dados de exemplo (`MOCK_CAMPANHAS`, `MOCK_PRESTACOES`), sinalizando isso com um aviso âmbar. Erros 4xx (validação de negócio) são mostrados como erro real ao usuário.

## Como rodar

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000
# produção
npm run build && npm start
```

Variáveis de ambiente: copie `.env.example` para `.env.local` e ajuste `NEXT_PUBLIC_API_URL` se o backend não estiver em `http://localhost:8000`.

### Com Docker

```bash
docker build --build-arg NEXT_PUBLIC_API_URL=http://localhost:8000 -t raiz-frontend .
docker run --rm -p 3000:3000 raiz-frontend
```

> `NEXT_PUBLIC_*` é embutido no bundle do navegador durante o build; `localhost` é a máquina de quem abre a página. O `Dockerfile` usa `output: 'standalone'`.

## Estrutura

```
frontend/
├── package.json · next.config.mjs · jsconfig.json
├── Dockerfile · .dockerignore · .env.example
├── public/favicon.svg
├── lib/
│   ├── api.js          # fetch com timeout, normalização de campos e fallback mock
│   └── format.js       # BRL, datas, percentual, prazo
├── components/
│   ├── Estados.jsx          # AvisoMock, Carregando, EstadoErro, EstadoVazio, BarraProgresso
│   ├── CampanhaCard.jsx     # cartão da campanha na listagem
│   ├── ResumoCampanha.jsx   # cabeçalho + arrecadação no detalhe
│   ├── PrestacaoContas.jsx  # tabela de lançamentos com total e saldo
│   ├── DoacaoForm.jsx       # formulário de doação (client component)
│   └── FormularioCampanha.jsx  # criação de campanha (client component)
└── app/
    ├── layout.js            # <html lang="pt-BR">, cabeçalho, rodapé, metadados
    ├── globals.css
    ├── page.js              # / → campanhas + filtro por categoria
    ├── campanhas/[id]/page.js  # /campanhas/:id → detalhe + doação + prestação de contas
    └── nova/page.js         # /nova → criar campanha
```

## Rotas e fluxos

| Rota | Descrição |
| --- | --- |
| `/` | Hero com totais, filtro por categoria, grade de campanhas com barra de progresso, valor arrecadado/meta e apoiadores. |
| `/campanhas/[id]` | Detalhe com barra de progresso, estatísticas, prestação de contas em tabela (total utilizado e saldo) e formulário de doação ao lado (sticky no desktop). |
| `/nova` | Formulário de criação com validação no cliente; ao publicar, mostra confirmação com link para a campanha criada. |

- **Doação:** `POST /api/campanhas/:id/doacoes`. Se a resposta trouxer `url`? não se aplica aqui — mostramos confirmação com status/identificador. Em fallback (API fora), a doação é marcada como "simulada" e o total na tela é incrementado só na sessão.
- **Criação em modo demo:** se `POST /api/campanhas` falhar por rede, a campanha é guardada em `sessionStorage` (`raiz.campanhas.mock`) e o detalhe dela abre com os dados criados enquanto a aba estiver aberta.

## Contrato assumido com o backend

| Método | Rota | Corpo | Resposta esperada |
| --- | --- | --- | --- |
| GET | `/api/campanhas` | — | `[{ id, titulo, descricao, categoria, comunidade?, meta, arrecadado, apoiadores, prazo?, criador?, criadaEm? }]` ou `{ campanhas: [...] }` |
| GET | `/api/campanhas/:id` | — | Objeto da campanha (ou `{ campanha: {...} }`; pode incluir `prestacaoContas`) |
| GET | `/api/campanhas/:id/prestacao-contas` | — | `[{ id, descricao, valor, data, categoria }]` ou `{ prestacaoContas: [...] }` |
| POST | `/api/campanhas/:id/doacoes` | `{ valor, nome?, mensagem? }` | `{ id?, status? }` (qualquer 2xx) |
| POST | `/api/campanhas` | `{ titulo, descricao, categoria, comunidade, criador, meta, prazo }` | Campanha criada (com `id`) ou `{ campanha: {...} }` |

Valores monetários em reais (número). `prazo` em ISO-8601 ou `null`. Os normalizadores em `lib/api.js` aceitam variações comuns (`objetivo`/`metaValor`, `valorArrecadado`/`totalDoado`, `dataFim`/`encerraEm`, listas envolvidas em objeto, etc.). Se o backend usar outros nomes, ajuste `normalizarCampanha`/`normalizarPrestacao`.

## Acessibilidade e responsividade

- HTML semântico (`header`, `nav`, `main`, `section`, `article`, `aside`, `table` com `caption`, `thead`/`scope`), link "Pular para o conteúdo".
- Barra de progresso com `role="progressbar"` e `aria-valuenow`; filtros com `aria-pressed`; mensagens com `role="status"`/`role="alert"`.
- Formulários com `<label htmlFor>`, `aria-invalid`, `aria-describedby`, textos de ajuda e validação em pt-BR (valor mínimo/máximo, e-mail não se aplica, datas futuras).
- Foco visível (`:focus-visible`), contraste alto no tema escuro, `prefers-reduced-motion` respeitado.
- Layout em grade que colapsa para uma coluna abaixo de 960 px (detalhe) e 640 px (formulários, chips de valores).

## O que não foi executado

Neste ambiente (Windows, sem backend no ar) **não rodei `npm install`, `npm run build`, `next dev` nem testes no navegador**. Os arquivos foram revisados manualmente: JSON/JS válidos, imports relativos corretos, `'use client'` nas páginas/componentes que usam hooks e eventos, e `Dockerfile` coerente com `output: 'standalone'` (a pasta `public/` existe com o favicon).
