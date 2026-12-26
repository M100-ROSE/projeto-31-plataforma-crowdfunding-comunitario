# Crowdfunding Comunitário — Raiz

Plataforma de financiamento coletivo para projetos de bairro com transparência total: campanhas com meta e progresso, doações de apoiadores (pseudonimizadas no backend), registro de despesas com comprovante e prestação de contas.

- **Frontend:** Next.js 14 (App Router) + React 18, JavaScript/JSX, CSS global
- **Backend:** Python 3.12 + FastAPI + Uvicorn, persistência em JSON local (`backend/data/*.json`)
- **Portas padrão:** backend `8000` (`/docs` com Swagger) · frontend `3000`

> **Decisão de stack:** a especificação original citava FastAPI + Django REST Framework, mas foi implementado **apenas FastAPI** (mais leve, um único processo, OpenAPI automático). Não há Django neste projeto.

## Estrutura de pastas

```
projeto-31-plataforma-crowdfunding-comunitario/
├── backend/                  # API FastAPI
│   ├── app/                  # main.py, models.py, store.py, security.py
│   ├── tests/test_api.py     # testes pytest
│   ├── requirements.txt
│   ├── requirements-dev.txt
│   ├── Dockerfile
│   └── README.md
├── frontend/                 # Next.js App Router
│   ├── app/                  # layout, page (campanhas), campanhas/[id], nova
│   ├── components/           # CampanhaCard, DoacaoForm, PrestacaoContas, etc.
│   ├── lib/                  # api.js, format.js
│   ├── public/favicon.svg
│   ├── next.config.mjs       # output: 'standalone'
│   ├── .env.example
│   ├── Dockerfile
│   ├── package.json
│   └── README.md
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Como rodar localmente

### Backend (Python 3.12+)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate                # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Testes:

```bash
pip install -r requirements-dev.txt
pytest -q
```

### Frontend (Node.js 18+; recomendado 20+)

```bash
cd frontend
npm install
npm run dev                # http://localhost:3000
# produção:
npm run build && npm start
```

Copie `frontend/.env.example` para `frontend/.env.local` e ajuste `NEXT_PUBLIC_API_URL` se necessário (padrão `http://localhost:8000`). Essa variável é embutida no bundle do navegador em tempo de build.

## Docker Compose

```bash
docker compose up --build
```

- `backend`: build de `./backend`, expõe `http://localhost:8000`, persiste em `crowdfunding-data` (`/app/data`).
- `frontend`: build de `./frontend` (Next.js standalone) exposto em `http://localhost:3000`, com `NEXT_PUBLIC_API_URL=http://localhost:8000` injetado no build. O navegador acessa o backend pela porta 8000 publicada no host.

## Variáveis de ambiente

| Variável | Camada | Padrão | Descrição |
| --- | --- | --- | --- |
| `PORT` | backend | `8000` | Porta HTTP |
| `DATA_DIR` | backend | `data` (`/app/data` no Docker) | Diretório dos JSONs de campanhas, doações e despesas |
| `PSEUDO_KEY` | backend | chave de demonstração | Chave da pseudonimização/criptografia simulada de doadores |
| `CORS_ORIGINS` | backend | `*` | Origens permitidas, separadas por vírgula |
| `NEXT_PUBLIC_API_URL` | frontend (build) | `http://localhost:8000` | URL pública do backend (embutida no bundle) |
| `PORT` / `HOSTNAME` | frontend (container) | `3000` / `0.0.0.0` | Defina pelo Dockerfile do Next standalone |

## O que foi testado

- **Backend (Python/FastAPI):** `pytest -q` executado no fechamento — **9 testes passando**. Testes rodados com Python 3.14 e FastAPI 0.168 (o Dockerfile usa Python 3.12).
- **Frontend (Next.js):** **não foi instalado nem buildado** (`npm install`, `npm run build`, `next dev` não executados) e não houve teste em navegador.
- **Integração front/back:** não validada de ponta a ponta. Há divergências de contrato conhecidas entre o frontend e o backend, que devem ser alinhadas antes do uso integrado:
  - doação: o frontend envia `{ valor, nome?, mensagem? }` e o backend espera `{ valor, doador }`;
  - prestação de contas: o backend devolve um objeto com `resumo`, `receitas[]` e `despesas[]`, enquanto o frontend trata listas ou `{ prestacaoContas: [...] }`;
  - criação de campanha: o frontend envia `comunidade` e `prazo`, campos que não fazem parte do modelo do backend.
- **Docker:** `docker compose up --build` não foi executado; o `docker-compose.yml` foi apenas validado sintaticamente.
- **Dados:** os arquivos em `backend/data/` são gerados pelo seed em tempo de execução e não são versionados (estão no `.gitignore`).

## Documentação interna

- [Backend — README](backend/README.md)
- [Frontend — README](frontend/README.md)
