"""API FastAPI do crowdfunding comunitário com transparência e prestação de contas."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import __version__
from .models import (
    CATEGORIAS_CAMPANHA,
    CATEGORIAS_DESPESA,
    CampanhaCreate,
    DespesaCreate,
    DoacaoCreate,
    normalizar_categoria_campanha,
)
from .store import (
    NaoEncontradoError,
    RegraNegocioError,
    Store,
    agora_iso,
    resolver_data_dir,
)

SERVICO = "crowdfunding-comunitario-api"


def _origens_cors() -> list[str]:
    bruto = os.environ.get("CORS_ORIGINS", "*").strip()
    if not bruto or bruto == "*":
        return ["*"]
    return [o.strip() for o in bruto.split(",") if o.strip()]


def _doacao_publica(doacao: dict[str, Any]) -> dict[str, Any]:
    """Remove o blob cifrado; a API expõe apenas o pseudônimo."""
    return {
        "id": doacao["id"],
        "campanhaId": doacao["campanhaId"],
        "valor": doacao["valor"],
        "doadorPseudonimo": doacao["doadorPseudonimo"],
        "criadaEm": doacao["criadaEm"],
    }


def _despesa_publica(despesa: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": despesa["id"],
        "campanhaId": despesa["campanhaId"],
        "descricao": despesa["descricao"],
        "categoria": despesa["categoria"],
        "valor": despesa["valor"],
        "comprovante": despesa["comprovante"],
        "registradaEm": despesa["registradaEm"],
    }


def create_app(data_dir: str | Path | None = None) -> FastAPI:
    """Fábrica da aplicação; permite apontar para um diretório de dados temporário nos testes."""
    store = Store(resolver_data_dir(data_dir))

    app = FastAPI(
        title="API Crowdfunding Comunitário",
        description=(
            "Marketplace de projetos sociais com transparência total. "
            "Persistência em JSON local (data/*.json); doadores são pseudonimizados "
            "e armazenados com criptografia simulada."
        ),
        version=__version__,
    )
    app.state.store = store

    app.add_middleware(
        CORSMiddleware,
        allow_origins=_origens_cors(),
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(NaoEncontradoError)
    async def tratar_nao_encontrado(_request: Request, exc: NaoEncontradoError) -> JSONResponse:
        return JSONResponse(status_code=404, content={"erro": str(exc)})

    @app.exception_handler(RegraNegocioError)
    async def tratar_regra(_request: Request, exc: RegraNegocioError) -> JSONResponse:
        return JSONResponse(status_code=409, content={"erro": str(exc)})

    @app.get("/api/health", tags=["sistema"])
    def health() -> dict[str, Any]:
        return {
            "status": "ok",
            "servico": SERVICO,
            "versao": __version__,
            "timestamp": agora_iso(),
            "persistencia": "json",
            "criptografia": "simulada",
        }

    @app.get("/api/categorias", tags=["catálogo"])
    def categorias() -> dict[str, Any]:
        return {
            "campanhas": [{"id": k, "rotulo": v} for k, v in CATEGORIAS_CAMPANHA.items()],
            "despesas": [{"id": k, "rotulo": v} for k, v in CATEGORIAS_DESPESA.items()],
        }

    @app.get("/api/campanhas", tags=["campanhas"])
    def listar_campanhas(
        categoria: str | None = Query(default=None, description="Filtra por categoria canônica."),
        status: Literal["ativa", "concluida"] | None = Query(default=None),
        busca: str | None = Query(default=None, max_length=100, description="Busca em título e descrição."),
        limite: int = Query(default=50, ge=1, le=100),
        offset: int = Query(default=0, ge=0),
    ) -> dict[str, Any]:
        itens = store.campanhas_serializadas()

        if categoria:
            try:
                categoria_norm = normalizar_categoria_campanha(categoria)
            except ValueError as exc:
                raise HTTPException(status_code=422, detail=str(exc)) from exc
            itens = [c for c in itens if c["categoria"] == categoria_norm]
        if status:
            itens = [c for c in itens if c["status"] == status]
        if busca and busca.strip():
            termo = busca.strip().lower()
            itens = [
                c for c in itens if termo in c["titulo"].lower() or termo in c["descricao"].lower()
            ]

        # Mais recentes primeiro; o seed mantém ordem estável por criadaEm.
        itens.sort(key=lambda c: c["criadaEm"], reverse=True)
        total = len(itens)
        pagina = itens[offset : offset + limite]
        return {"total": total, "limite": limite, "offset": offset, "campanhas": pagina}

    @app.post("/api/campanhas", status_code=201, tags=["campanhas"])
    def criar_campanha(payload: CampanhaCreate) -> dict[str, Any]:
        campanha = store.criar_campanha(
            titulo=payload.titulo,
            descricao=payload.descricao,
            meta=payload.meta,
            categoria=payload.categoria,
        )
        return {"campanha": store.resumo_campanha(campanha["id"])}

    @app.get("/api/campanhas/{campanha_id}", tags=["campanhas"])
    def obter_campanha(campanha_id: str) -> dict[str, Any]:
        resumo = store.resumo_campanha(campanha_id)
        doacoes = [_doacao_publica(d) for d in store.listar_doacoes(campanha_id)]
        despesas = [_despesa_publica(d) for d in store.listar_despesas(campanha_id)]
        return {"campanha": resumo, "doacoes": doacoes, "despesas": despesas}

    @app.post("/api/campanhas/{campanha_id}/doacoes", status_code=201, tags=["doações"])
    def doar(campanha_id: str, payload: DoacaoCreate) -> dict[str, Any]:
        campanha, doacao = store.registrar_doacao(campanha_id, payload.valor, payload.doador)
        return {
            "doacao": _doacao_publica(doacao),
            "campanha": store.resumo_campanha(campanha["id"]),
        }

    @app.post("/api/campanhas/{campanha_id}/despesas", status_code=201, tags=["prestação de contas"])
    def registrar_despesa(campanha_id: str, payload: DespesaCreate) -> dict[str, Any]:
        campanha, despesa = store.registrar_despesa(
            campanha_id, payload.descricao, payload.valor, payload.categoria, payload.comprovante
        )
        return {
            "despesa": _despesa_publica(despesa),
            "campanha": store.resumo_campanha(campanha["id"]),
        }

    @app.get("/api/campanhas/{campanha_id}/prestacao-contas", tags=["prestação de contas"])
    def prestacao_contas(campanha_id: str) -> dict[str, Any]:
        return store.prestacao_contas(campanha_id)

    return app


app = create_app()
