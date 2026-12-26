"""Persistência em arquivos JSON (data/*.json) e regras de negócio."""

from __future__ import annotations

import json
import os
import tempfile
import threading
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from .security import criptografar_simulado, pseudonimizar

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR_PADRAO = BASE_DIR / "data"

ARQUIVO_CAMPANHAS = "campanhas.json"
ARQUIVO_DOACOES = "doacoes.json"
ARQUIVO_DESPESAS = "despesas.json"


class NaoEncontradoError(Exception):
    """Recurso inexistente (mapeado para HTTP 404)."""


class RegraNegocioError(Exception):
    """Violação de regra de negócio (mapeada para HTTP 409)."""


def agora() -> datetime:
    return datetime.now(timezone.utc)


def agora_iso() -> str:
    return agora().isoformat(timespec="seconds").replace("+00:00", "Z")


def _iso(data: datetime) -> str:
    return data.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def _round2(valor: float) -> float:
    return round(float(valor) + 0.0, 2)


def resolver_data_dir(data_dir: str | os.PathLike[str] | None = None) -> Path:
    if data_dir is not None:
        return Path(data_dir)
    return Path(os.environ.get("DATA_DIR") or DATA_DIR_PADRAO)


def _id(prefixo: str, tamanho: int = 12) -> str:
    return f"{prefixo}-{uuid.uuid4().hex[:tamanho]}"


class Store:
    """Repositório JSON com lock, escrita atômica e seed inicial."""

    def __init__(self, data_dir: Path):
        self._dir = Path(data_dir)
        self._lock = threading.RLock()
        self._campanhas: list[dict[str, Any]] = []
        self._doacoes: list[dict[str, Any]] = []
        self._despesas: list[dict[str, Any]] = []
        self._carregar()

    # ------------------------------------------------------------------ I/O
    @property
    def arquivos(self) -> dict[str, Path]:
        return {
            "campanhas": self._dir / ARQUIVO_CAMPANHAS,
            "doacoes": self._dir / ARQUIVO_DOACOES,
            "despesas": self._dir / ARQUIVO_DESPESAS,
        }

    def _ler(self, caminho: Path) -> list[dict[str, Any]] | None:
        if not caminho.exists():
            return None
        try:
            with caminho.open("r", encoding="utf-8") as fh:
                dados = json.load(fh)
        except (OSError, json.JSONDecodeError):
            return None
        if isinstance(dados, dict) and isinstance(dados.get("itens"), list):
            return dados["itens"]
        return dados if isinstance(dados, list) else None

    def _gravar(self, caminho: Path, itens: list[dict[str, Any]]) -> None:
        self._dir.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=str(self._dir), prefix=".tmp-", suffix=".json")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(itens, fh, ensure_ascii=False, indent=2)
            os.replace(tmp, caminho)
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)

    def _carregar(self) -> None:
        arquivos = self.arquivos
        campanhas = self._ler(arquivos["campanhas"])
        doacoes = self._ler(arquivos["doacoes"])
        despesas = self._ler(arquivos["despesas"])
        if campanhas is None and doacoes is None and despesas is None:
            self._semear()
            self._persistir_tudo()
            return
        self._campanhas = campanhas or []
        self._doacoes = doacoes or []
        self._despesas = despesas or []

    def _persistir_tudo(self) -> None:
        self._gravar(self.arquivos["campanhas"], self._campanhas)
        self._gravar(self.arquivos["doacoes"], self._doacoes)
        self._gravar(self.arquivos["despesas"], self._despesas)

    # ------------------------------------------------------------------ seed
    def _semear(self) -> None:
        base = agora()

        def campanha(cid: str, titulo: str, descricao: str, categoria: str, meta: float, dias_atras: int) -> dict[str, Any]:
            criada = base - timedelta(days=dias_atras)
            return {
                "id": cid,
                "titulo": titulo,
                "descricao": descricao,
                "categoria": categoria,
                "meta": _round2(meta),
                "status": "ativa",
                "criadaEm": _iso(criada),
                "atualizadaEm": _iso(criada),
            }

        self._campanhas = [
            campanha(
                "camp-horta",
                "Horta comunitária no Jardim Esperança",
                "Implantação de uma horta comunitária com canteiros acessíveis, composteira e oficinas de educação ambiental para 40 famílias do bairro.",
                "meio_ambiente",
                15000.00,
                40,
            ),
            campanha(
                "camp-biblioteca",
                "Biblioteca itinerante para crianças",
                "Aquisição de livros infantis e reforma de um ônibus para levar leitura e contação de histórias a escolas públicas da zona rural.",
                "educacao",
                12000.00,
                28,
            ),
            campanha(
                "camp-veterinaria",
                "Cirurgias veterinárias para animais resgatados",
                "Custeio de cirurgias, exames e medicamentos para cães e gatos resgatados por protetores independentes da cidade.",
                "saude",
                8000.00,
                60,
            ),
            campanha(
                "camp-musica",
                "Oficina de música para jovens",
                "Compra de instrumentos e manutenção de aulas gratuitas de violão, percussão e canto para 60 adolescentes em situação de vulnerabilidade.",
                "cultura",
                20000.00,
                12,
            ),
        ]

        def doacao(cid: str, valor: float, doador: str, dias_atras: int) -> dict[str, Any]:
            return {
                "id": _id("doa"),
                "campanhaId": cid,
                "valor": _round2(valor),
                "doadorPseudonimo": pseudonimizar(doador),
                "doadorCriptografado": criptografar_simulado(doador),
                "criadaEm": _iso(base - timedelta(days=dias_atras, hours=3)),
            }

        self._doacoes = [
            doacao("camp-horta", 500.00, "Ana Beatriz Souza", 35),
            doacao("camp-horta", 1000.00, "Carlos Eduardo Lima", 30),
            doacao("camp-horta", 250.50, "Ana Beatriz Souza", 21),
            doacao("camp-horta", 750.00, "Padaria Pão do Bairro", 14),
            doacao("camp-horta", 300.00, "Marcos Vinícius Alves", 6),
            doacao("camp-biblioteca", 1200.00, "Lúcia Helena Ferreira", 25),
            doacao("camp-biblioteca", 800.00, "Instituto Ler é Viver", 18),
            doacao("camp-biblioteca", 350.00, "Rafaela Gomes", 5),
            doacao("camp-veterinaria", 4000.00, "Clínica Bicho Feliz", 55),
            doacao("camp-veterinaria", 2500.00, "Fernanda Oliveira", 44),
            doacao("camp-veterinaria", 1500.00, "Anônimo", 33),
            doacao("camp-musica", 1500.00, "Escola de Música Harmonia", 10),
            doacao("camp-musica", 2500.00, "João Pedro Martins", 4),
        ]

        def despesa(cid: str, descricao: str, valor: float, categoria: str, dias_atras: int, comprovante: str | None = None) -> dict[str, Any]:
            return {
                "id": _id("desp"),
                "campanhaId": cid,
                "descricao": descricao,
                "valor": _round2(valor),
                "categoria": categoria,
                "comprovante": comprovante,
                "registradaEm": _iso(base - timedelta(days=dias_atras, hours=1)),
            }

        self._despesas = [
            despesa("camp-horta", "Mudas, sementes e substrato", 450.00, "materiais", 20, "https://comprovantes.exemplo/mudas-001.pdf"),
            despesa("camp-horta", "Aluguel de betoneira e ferramentas", 380.50, "servicos", 10, "https://comprovantes.exemplo/ferramentas-002.pdf"),
            despesa("camp-biblioteca", "Acervo de livros infantis (120 exemplares)", 900.00, "materiais", 12, "https://comprovantes.exemplo/livros-003.pdf"),
            despesa("camp-veterinaria", "Cirurgia ortopédica — cão resgatado", 3200.00, "servicos", 40, "https://comprovantes.exemplo/cirurgia-004.pdf"),
            despesa("camp-veterinaria", "Medicamentos e exames laboratoriais", 850.00, "materiais", 30, "https://comprovantes.exemplo/medicamentos-005.pdf"),
            despesa("camp-musica", "Compra de violões e pandeiros", 1800.00, "materiais", 5, "https://comprovantes.exemplo/instrumentos-006.pdf"),
        ]

        # Recalcula status/arrecadado a partir das doações (campanha veterinária atinge a meta).
        for camp in self._campanhas:
            total = _round2(sum(d["valor"] for d in self._doacoes if d["campanhaId"] == camp["id"]))
            if total >= camp["meta"]:
                camp["status"] = "concluida"
                ultima = max(
                    (d["criadaEm"] for d in self._doacoes if d["campanhaId"] == camp["id"]),
                    default=camp["criadaEm"],
                )
                camp["atualizadaEm"] = ultima

    # ------------------------------------------------------------------ campanhas
    def listar_campanhas(self) -> list[dict[str, Any]]:
        with self._lock:
            return json.loads(json.dumps(self._campanhas))

    def buscar_campanha(self, campanha_id: str) -> dict[str, Any] | None:
        with self._lock:
            for camp in self._campanhas:
                if camp["id"] == campanha_id:
                    return json.loads(json.dumps(camp))
            return None

    def criar_campanha(self, titulo: str, descricao: str, meta: float, categoria: str) -> dict[str, Any]:
        with self._lock:
            agora_txt = agora_iso()
            camp = {
                "id": _id("camp", 8),
                "titulo": titulo,
                "descricao": descricao,
                "categoria": categoria,
                "meta": _round2(meta),
                "status": "ativa",
                "criadaEm": agora_txt,
                "atualizadaEm": agora_txt,
            }
            self._campanhas.append(camp)
            self._gravar(self.arquivos["campanhas"], self._campanhas)
            return json.loads(json.dumps(camp))

    # ------------------------------------------------------------------ doações
    def _arrecadado(self, campanha_id: str) -> float:
        return _round2(sum(d["valor"] for d in self._doacoes if d["campanhaId"] == campanha_id))

    def _total_despesas(self, campanha_id: str) -> float:
        return _round2(sum(d["valor"] for d in self._despesas if d["campanhaId"] == campanha_id))

    def registrar_doacao(self, campanha_id: str, valor: float, doador: str) -> tuple[dict[str, Any], dict[str, Any]]:
        with self._lock:
            camp = next((c for c in self._campanhas if c["id"] == campanha_id), None)
            if camp is None:
                raise NaoEncontradoError("Campanha não encontrada.")
            if camp["status"] != "ativa":
                raise RegraNegocioError("Campanha já concluída: não aceita novas doações.")
            valor = _round2(valor)
            if valor <= 0:
                raise RegraNegocioError("O valor da doação deve ser maior que zero.")
            quando = agora_iso()
            doacao = {
                "id": _id("doa"),
                "campanhaId": campanha_id,
                "valor": valor,
                "doadorPseudonimo": pseudonimizar(doador),
                "doadorCriptografado": criptografar_simulado(doador),
                "criadaEm": quando,
            }
            self._doacoes.append(doacao)
            camp["atualizadaEm"] = quando
            if self._arrecadado(campanha_id) >= camp["meta"]:
                camp["status"] = "concluida"
            self._gravar(self.arquivos["doacoes"], self._doacoes)
            self._gravar(self.arquivos["campanhas"], self._campanhas)
            return json.loads(json.dumps(camp)), json.loads(json.dumps(doacao))

    def listar_doacoes(self, campanha_id: str) -> list[dict[str, Any]]:
        with self._lock:
            itens = [d for d in self._doacoes if d["campanhaId"] == campanha_id]
            itens.sort(key=lambda d: d["criadaEm"], reverse=True)
            return json.loads(json.dumps(itens))

    # ------------------------------------------------------------------ despesas
    def registrar_despesa(
        self, campanha_id: str, descricao: str, valor: float, categoria: str, comprovante: str | None
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        with self._lock:
            camp = next((c for c in self._campanhas if c["id"] == campanha_id), None)
            if camp is None:
                raise NaoEncontradoError("Campanha não encontrada.")
            valor = _round2(valor)
            arrecadado = self._arrecadado(campanha_id)
            saldo = _round2(arrecadado - self._total_despesas(campanha_id))
            if valor > saldo:
                raise RegraNegocioError(
                    f"Despesa de R$ {valor:.2f} excede o saldo disponível de R$ {saldo:.2f}."
                )
            quando = agora_iso()
            despesa = {
                "id": _id("desp"),
                "campanhaId": campanha_id,
                "descricao": descricao,
                "valor": valor,
                "categoria": categoria,
                "comprovante": comprovante,
                "registradaEm": quando,
            }
            self._despesas.append(despesa)
            camp["atualizadaEm"] = quando
            self._gravar(self.arquivos["despesas"], self._despesas)
            self._gravar(self.arquivos["campanhas"], self._campanhas)
            return json.loads(json.dumps(camp)), json.loads(json.dumps(despesa))

    def listar_despesas(self, campanha_id: str) -> list[dict[str, Any]]:
        with self._lock:
            itens = [d for d in self._despesas if d["campanhaId"] == campanha_id]
            itens.sort(key=lambda d: d["registradaEm"], reverse=True)
            return json.loads(json.dumps(itens))

    # ------------------------------------------------------------------ visões
    def resumo_campanha(self, campanha_id: str) -> dict[str, Any]:
        with self._lock:
            return self._resumo(self._campanha_ou_erro(campanha_id))

    def _campanha_ou_erro(self, campanha_id: str) -> dict[str, Any]:
        for camp in self._campanhas:
            if camp["id"] == campanha_id:
                return camp
        raise NaoEncontradoError("Campanha não encontrada.")

    def _resumo(self, camp: dict[str, Any]) -> dict[str, Any]:
        cid = camp["id"]
        arrecadado = self._arrecadado(cid)
        despesas = self._total_despesas(cid)
        doacoes = [d for d in self._doacoes if d["campanhaId"] == cid]
        progresso = 0.0 if camp["meta"] <= 0 else min(100.0, round(arrecadado / camp["meta"] * 100, 2))
        return {
            "id": camp["id"],
            "titulo": camp["titulo"],
            "descricao": camp["descricao"],
            "categoria": camp["categoria"],
            "meta": camp["meta"],
            "arrecadado": arrecadado,
            "totalDespesas": despesas,
            "saldoDisponivel": _round2(arrecadado - despesas),
            "progressoPercentual": progresso,
            "totalDoadores": len({d["doadorPseudonimo"] for d in doacoes}),
            "totalDoacoes": len(doacoes),
            "status": camp["status"],
            "criadaEm": camp["criadaEm"],
            "atualizadaEm": camp["atualizadaEm"],
        }

    def campanhas_serializadas(self) -> list[dict[str, Any]]:
        with self._lock:
            return [self._resumo(c) for c in self._campanhas]

    def prestacao_contas(self, campanha_id: str) -> dict[str, Any]:
        with self._lock:
            camp = self._campanha_ou_erro(campanha_id)
            resumo = self._resumo(camp)
            receitas = [
                {
                    "id": d["id"],
                    "tipo": "doacao",
                    "valor": d["valor"],
                    "doadorPseudonimo": d["doadorPseudonimo"],
                    "data": d["criadaEm"],
                }
                for d in sorted(
                    (d for d in self._doacoes if d["campanhaId"] == campanha_id),
                    key=lambda d: d["criadaEm"],
                    reverse=True,
                )
            ]
            despesas = [
                {
                    "id": d["id"],
                    "tipo": "despesa",
                    "descricao": d["descricao"],
                    "categoria": d["categoria"],
                    "valor": d["valor"],
                    "comprovante": d["comprovante"],
                    "data": d["registradaEm"],
                }
                for d in sorted(
                    (d for d in self._despesas if d["campanhaId"] == campanha_id),
                    key=lambda d: d["registradaEm"],
                    reverse=True,
                )
            ]
            arrecadado = resumo["arrecadado"]
            percentual_executado = (
                0.0 if arrecadado <= 0 else round(resumo["totalDespesas"] / arrecadado * 100, 2)
            )
            return {
                "campanhaId": campanha_id,
                "titulo": camp["titulo"],
                "meta": camp["meta"],
                "status": camp["status"],
                "resumo": {
                    "arrecadado": arrecadado,
                    "totalDespesas": resumo["totalDespesas"],
                    "saldoDisponivel": resumo["saldoDisponivel"],
                    "progressoPercentual": resumo["progressoPercentual"],
                    "percentualExecutado": percentual_executado,
                    "totalDoacoes": resumo["totalDoacoes"],
                    "totalDoadores": resumo["totalDoadores"],
                    "totalDespesasRegistradas": len(despesas),
                },
                "receitas": receitas,
                "despesas": despesas,
                "geradoEm": agora_iso(),
            }
