"""Modelos Pydantic e normalização de categorias do crowdfunding."""

from __future__ import annotations

import unicodedata
from typing import Literal

from pydantic import BaseModel, Field, field_validator

CategoriaCampanha = Literal[
    "educacao", "saude", "meio_ambiente", "cultura", "esporte", "comunidade", "outros"
]
CategoriaDespesa = Literal[
    "materiais", "servicos", "pessoal", "logistica", "infraestrutura", "outros"
]

CATEGORIAS_CAMPANHA: dict[str, str] = {
    "educacao": "Educação",
    "saude": "Saúde",
    "meio_ambiente": "Meio ambiente",
    "cultura": "Cultura",
    "esporte": "Esporte",
    "comunidade": "Comunidade",
    "outros": "Outros",
}

CATEGORIAS_DESPESA: dict[str, str] = {
    "materiais": "Materiais",
    "servicos": "Serviços",
    "pessoal": "Pessoal",
    "logistica": "Logística",
    "infraestrutura": "Infraestrutura",
    "outros": "Outros",
}

_ALIAS_CAMPANHA = {
    "meio ambiente": "meio_ambiente",
    "meio-ambiente": "meio_ambiente",
    "environment": "meio_ambiente",
    "education": "educacao",
    "health": "saude",
    "culture": "cultura",
    "sports": "esporte",
    "community": "comunidade",
    "other": "outros",
}


def _normalizar_chave(valor: str) -> str:
    decomposto = unicodedata.normalize("NFKD", valor.strip().lower())
    sem_acento = "".join(c for c in decomposto if not unicodedata.combining(c))
    return " ".join(sem_acento.replace("-", " ").split())


def normalizar_categoria_campanha(valor: str) -> str:
    chave = _normalizar_chave(valor)
    chave = _ALIAS_CAMPANHA.get(chave, chave)
    chave = chave.replace(" ", "_")
    if chave not in CATEGORIAS_CAMPANHA:
        raise ValueError(
            f"Categoria inválida: '{valor}'. Use uma de: {', '.join(CATEGORIAS_CAMPANHA)}."
        )
    return chave


def normalizar_categoria_despesa(valor: str) -> str:
    chave = _normalizar_chave(valor).replace(" ", "_")
    if chave not in CATEGORIAS_DESPESA:
        raise ValueError(
            f"Categoria de despesa inválida: '{valor}'. Use uma de: {', '.join(CATEGORIAS_DESPESA)}."
        )
    return chave


class CampanhaCreate(BaseModel):
    titulo: str = Field(min_length=3, max_length=120)
    descricao: str = Field(min_length=10, max_length=2000)
    meta: float = Field(gt=0, le=100_000_000, description="Meta de arrecadação em reais.")
    categoria: str = Field(description="educacao | saude | meio_ambiente | cultura | esporte | comunidade | outros")

    @field_validator("titulo", "descricao")
    @classmethod
    def limpar_texto(cls, valor: str) -> str:
        return " ".join(valor.split())

    @field_validator("categoria")
    @classmethod
    def validar_categoria(cls, valor: str) -> str:
        return normalizar_categoria_campanha(valor)


class DoacaoCreate(BaseModel):
    valor: float = Field(gt=0, le=1_000_000, description="Valor da doação em reais.")
    doador: str = Field(min_length=2, max_length=100, description="Nome do doador (será pseudonimizado).")

    @field_validator("doador")
    @classmethod
    def limpar_doador(cls, valor: str) -> str:
        return " ".join(valor.split())


class DespesaCreate(BaseModel):
    descricao: str = Field(min_length=3, max_length=200)
    valor: float = Field(gt=0, le=1_000_000)
    categoria: str = Field(default="outros", description="materiais | servicos | pessoal | logistica | infraestrutura | outros")
    comprovante: str | None = Field(
        default=None, max_length=500, description="URL ou referência do comprovante (opcional)."
    )

    @field_validator("descricao")
    @classmethod
    def limpar_descricao(cls, valor: str) -> str:
        return " ".join(valor.split())

    @field_validator("categoria")
    @classmethod
    def validar_categoria(cls, valor: str) -> str:
        return normalizar_categoria_despesa(valor)

    @field_validator("comprovante")
    @classmethod
    def limpar_comprovante(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        limpo = valor.strip()
        return limpo or None
