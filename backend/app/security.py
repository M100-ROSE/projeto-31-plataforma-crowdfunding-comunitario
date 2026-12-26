"""Pseudonimização e "criptografia" SIMULADAS para dados de doadores.

IMPORTANTE: isto é uma simulação didática, NÃO é criptografia segura.
- O nome do doador nunca é gravado em texto puro nos arquivos JSON.
- ``criptografar_simulado`` aplica XOR com um fluxo derivado de SHA-256 e uma
  chave de ambiente (``PSEUDO_KEY``), com prefixo ``enc:v1:``.
- ``pseudonimizar`` gera um pseudônimo estável via HMAC-SHA256 (ex.: ``Doador #A1B2C3``).
Em produção, substituir por AES-GCM/KMS e não expor o blob cifrado na API.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import os

PREFIXO_CRIPTO = "enc:v1:"
_CHAVE_DEMO = "crowdfunding-comunitario-chave-local-demo"


def _chave() -> bytes:
    return os.environ.get("PSEUDO_KEY", _CHAVE_DEMO).encode("utf-8")


def _fluxo(tamanho: int) -> bytes:
    blocos: list[bytes] = []
    total = 0
    contador = 0
    while total < tamanho:
        bloco = hashlib.sha256(_chave() + contador.to_bytes(4, "big")).digest()
        blocos.append(bloco)
        total += len(bloco)
        contador += 1
    return b"".join(blocos)[:tamanho]


def criptografar_simulado(texto: str) -> str:
    """Cifra o texto com XOR + fluxo SHA-256 e codifica em base64 URL-safe."""
    dados = texto.encode("utf-8")
    cifrado = bytes(a ^ b for a, b in zip(dados, _fluxo(len(dados))))
    return PREFIXO_CRIPTO + base64.urlsafe_b64encode(cifrado).decode("ascii")


def descriptografar_simulado(valor: str) -> str:
    """Inverso de ``criptografar_simulado`` (usado apenas em testes/auditoria)."""
    if not valor.startswith(PREFIXO_CRIPTO):
        raise ValueError("Valor não está no formato enc:v1:.")
    cifrado = base64.urlsafe_b64decode(valor[len(PREFIXO_CRIPTO) :].encode("ascii"))
    dados = bytes(a ^ b for a, b in zip(cifrado, _fluxo(len(cifrado))))
    return dados.decode("utf-8")


def pseudonimizar(doador: str) -> str:
    """Pseudônimo estável para o doador (HMAC-SHA256 -> 6 hex + prefixo)."""
    normalizado = " ".join(doador.strip().lower().split())
    digest = hmac.new(_chave(), normalizado.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"Doador #{digest[:6].upper()}"
