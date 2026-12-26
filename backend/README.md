# Backend — Plataforma de Crowdfunding Comunitário (FastAPI)

Marketplace de projetos sociais com transparência total: campanhas, doações pseudonimizadas, despesas com comprovante e prestação de contas.

> **Decisão de stack:** a especificação citava FastAPI + Django REST Framework; foi escolhido **apenas FastAPI** (mais leve, um só processo, docs OpenAPI automáticas). Não há Django neste backend.

## Rodar

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- Porta: `PORT` (padrão `8000`).
- Dados: `data/campanhas.json`, `data/doacoes.json`, `data/despesas.json` (diretório configurável por `DATA_DIR`). Na primeira execução o seed é criado.
- `PSEUDO_KEY`: chave usada na pseudonimização/criptografia simulada (padrão de demonstração).
- `CORS_ORIGINS`: origens separadas por vírgula (padrão `*`).
- Docs: `http://localhost:8000/docs`.

## Testes

```bash
pip install -r requirements-dev.txt
pytest -q
```

## Privacidade dos doadores (simulada)

- O nome do doador **nunca** é gravado em texto puro nem retornado pela API.
- `doacoes.json` guarda `doadorPseudonimo` (`Doador #A1B2C3`, HMAC-SHA256 estável) e `doadorCriptografado` (`enc:v1:...`, XOR com fluxo SHA-256 + `PSEUDO_KEY`).
- A API expõe apenas `doadorPseudonimo`. **É uma simulação didática** — em produção use AES-GCM/KMS.

## Rotas

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | Status do serviço |
| GET | `/api/categorias` | Categorias canônicas de campanha e despesa |
| GET | `/api/campanhas?categoria=&status=&busca=&limite=50&offset=0` | Lista `{total, limite, offset, campanhas}`; `status`: `ativa` ou `concluida` |
| POST | `/api/campanhas` | `{titulo, descricao, meta, categoria}` → `201 {campanha}` |
| GET | `/api/campanhas/{id}` | `{campanha, doacoes[], despesas[]}` |
| POST | `/api/campanhas/{id}/doacoes` | `{valor, doador}` → `201 {doacao, campanha}` |
| POST | `/api/campanhas/{id}/despesas` | `{descricao, valor, categoria?, comprovante?}` → `201 {despesa, campanha}` |
| GET | `/api/campanhas/{id}/prestacao-contas` | `{campanhaId, titulo, meta, status, resumo, receitas[], despesas[], geradoEm}` |

Categorias de campanha: `educacao`, `saude`, `meio_ambiente`, `cultura`, `esporte`, `comunidade`, `outros` (aceita acentos/espaços, ex.: `"Meio Ambiente"`).
Categorias de despesa: `materiais`, `servicos`, `pessoal`, `logistica`, `infraestrutura`, `outros`.

### Regras

- Doação exige campanha `ativa` e `valor > 0`; ao atingir a meta a campanha vira `concluida` e rejeita novas doações (`409`).
- Despesa não pode exceder o saldo disponível (`arrecadado - totalDespesas`) → `409`.
- Erros de negócio: `{"erro": "..."}` (404/409); validação Pydantic: `422`.

### Objetos

```json
// campanha (resumo)
{"id":"camp-horta","titulo":"...","descricao":"...","categoria":"meio_ambiente","meta":15000.0,
 "arrecadado":2800.5,"totalDespesas":830.5,"saldoDisponivel":1970.0,"progressoPercentual":18.67,
 "totalDoadores":4,"totalDoacoes":5,"status":"ativa","criadaEm":"...","atualizadaEm":"..."}

// prestacao-contas.resumo
{"arrecadado":2800.5,"totalDespesas":830.5,"saldoDisponivel":1970.0,"progressoPercentual":18.67,
 "percentualExecutado":29.66,"totalDoacoes":5,"totalDoadores":4,"totalDespesasRegistradas":2}
```

Campanhas do seed (ids estáveis): `camp-horta`, `camp-biblioteca`, `camp-veterinaria` (concluída), `camp-musica`.

## Docker

```bash
docker build -t crowdfunding-api .
docker run --rm -p 8000:8000 -v crowdfunding-data:/app/data crowdfunding-api
```
