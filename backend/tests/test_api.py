"""Testes de integração do crowdfunding comunitário."""

from __future__ import annotations

import json

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.security import criptografar_simulado, descriptografar_simulado, pseudonimizar


@pytest.fixture()
def client(tmp_path):
    app = create_app(tmp_path)
    with TestClient(app) as c:
        yield c


def _criar_campanha(client, meta=1000.0, **extra):
    payload = {
        "titulo": "Reforma do centro comunitário",
        "descricao": "Reforma da cozinha e do salão de eventos do centro comunitário do bairro.",
        "meta": meta,
        "categoria": "comunidade",
    }
    payload.update(extra)
    return client.post("/api/campanhas", json=payload)


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
    assert r.json()["persistencia"] == "json"


def test_listar_campanhas_seed_e_filtros(client):
    r = client.get("/api/campanhas")
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["total"] == 4
    ids = {c["id"] for c in corpo["campanhas"]}
    assert {"camp-horta", "camp-biblioteca", "camp-veterinaria", "camp-musica"} <= ids

    horta = next(c for c in corpo["campanhas"] if c["id"] == "camp-horta")
    assert horta["arrecadado"] == 2800.5
    assert horta["totalDespesas"] == 830.5
    assert horta["saldoDisponivel"] == 1970.0
    assert horta["totalDoadores"] == 4  # Ana Beatriz doou duas vezes
    assert horta["progressoPercentual"] == 18.67
    assert horta["status"] == "ativa"

    r = client.get("/api/campanhas", params={"categoria": "meio ambiente"})
    assert r.json()["total"] == 1
    assert r.json()["campanhas"][0]["id"] == "camp-horta"

    r = client.get("/api/campanhas", params={"status": "concluida"})
    assert [c["id"] for c in r.json()["campanhas"]] == ["camp-veterinaria"]

    r = client.get("/api/campanhas", params={"busca": "biblioteca"})
    assert [c["id"] for c in r.json()["campanhas"]] == ["camp-biblioteca"]

    r = client.get("/api/campanhas", params={"limite": 2, "offset": 1})
    assert r.json()["total"] == 4
    assert len(r.json()["campanhas"]) == 2

    assert client.get("/api/campanhas", params={"categoria": "inexistente"}).status_code == 422


def test_criar_campanha_e_validacoes(client):
    r = _criar_campanha(client, meta=2500.5, categoria="Meio Ambiente", titulo="  Praça   arborizada  ")
    assert r.status_code == 201
    camp = r.json()["campanha"]
    assert camp["id"].startswith("camp-")
    assert camp["titulo"] == "Praça arborizada"
    assert camp["categoria"] == "meio_ambiente"
    assert camp["status"] == "ativa"
    assert camp["arrecadado"] == 0
    assert camp["progressoPercentual"] == 0

    assert _criar_campanha(client, meta=0).status_code == 422
    assert _criar_campanha(client, meta=-10).status_code == 422
    assert _criar_campanha(client, categoria="futebol").status_code == 422
    assert _criar_campanha(client, titulo="ab").status_code == 422
    assert client.get(f"/api/campanhas/{camp['id']}").status_code == 200
    assert client.get("/api/campanhas/camp-inexistente").status_code == 404


def test_doacoes_pseudonimizacao_e_conclusao(client):
    camp = _criar_campanha(client, meta=1000.0).json()["campanha"]
    cid = camp["id"]

    r = client.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 400.0, "doador": "Maria da Silva"})
    assert r.status_code == 201
    corpo = r.json()
    assert corpo["campanha"]["arrecadado"] == 400.0
    assert corpo["campanha"]["status"] == "ativa"
    assert corpo["campanha"]["progressoPercentual"] == 40.0
    assert corpo["doacao"]["doadorPseudonimo"].startswith("Doador #")
    assert "Maria" not in json.dumps(corpo, ensure_ascii=False)
    assert "doadorCriptografado" not in corpo["doacao"]

    r = client.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 600.0, "doador": "João Pereira"})
    assert r.status_code == 201
    assert r.json()["campanha"]["arrecadado"] == 1000.0
    assert r.json()["campanha"]["status"] == "concluida"
    assert r.json()["campanha"]["progressoPercentual"] == 100.0

    # Campanha concluída não aceita novas doações.
    r = client.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 10.0, "doador": "Ana"})
    assert r.status_code == 409
    assert "concluída" in r.json()["erro"]

    # Validações e campanha inexistente.
    assert client.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 0, "doador": "Ana"}).status_code == 422
    assert client.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 10, "doador": ""}).status_code == 422
    assert client.post("/api/campanhas/camp-nada/doacoes", json={"valor": 10, "doador": "Ana"}).status_code == 404


def test_mesmo_doador_gera_mesmo_pseudonimo(client):
    camp = _criar_campanha(client, meta=5000.0).json()["campanha"]
    cid = camp["id"]
    p1 = client.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 10, "doador": "Ana Paula"}).json()["doacao"]["doadorPseudonimo"]
    p2 = client.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 20, "doador": "  ana   paula "}).json()["doacao"]["doadorPseudonimo"]
    assert p1 == p2
    assert client.get(f"/api/campanhas/{cid}").json()["campanha"]["totalDoadores"] == 1


def test_prestacao_contas_e_despesas(client, tmp_path):
    r = client.get("/api/campanhas/camp-horta/prestacao-contas")
    assert r.status_code == 200
    pc = r.json()
    assert pc["resumo"]["arrecadado"] == 2800.5
    assert pc["resumo"]["totalDespesas"] == 830.5
    assert pc["resumo"]["saldoDisponivel"] == 1970.0
    assert pc["resumo"]["percentualExecutado"] == 29.66
    assert pc["resumo"]["totalDoacoes"] == 5
    assert pc["resumo"]["totalDespesasRegistradas"] == 2
    assert len(pc["receitas"]) == 5
    assert len(pc["despesas"]) == 2
    assert all("doadorPseudonimo" in item for item in pc["receitas"])
    assert all("doadorCriptografado" not in item for item in pc["receitas"])
    assert "Ana Beatriz" not in json.dumps(pc, ensure_ascii=False)

    # Nova campanha: doação de 500, despesa de 200 e tentativa de despesa acima do saldo.
    cid = _criar_campanha(client, meta=2000.0).json()["campanha"]["id"]
    client.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 500.0, "doador": "Empresa X"})
    r = client.post(
        f"/api/campanhas/{cid}/despesas",
        json={"descricao": "Compra de tintas", "valor": 200.0, "categoria": "materiais", "comprovante": "https://nf.exemplo/1"},
    )
    assert r.status_code == 201
    assert r.json()["campanha"]["saldoDisponivel"] == 300.0
    assert r.json()["despesa"]["categoria"] == "materiais"

    r = client.post(
        f"/api/campanhas/{cid}/despesas",
        json={"descricao": "Serviço de pintura", "valor": 400.0, "categoria": "servicos"},
    )
    assert r.status_code == 409
    assert "saldo disponível" in r.json()["erro"]

    assert client.post(f"/api/campanhas/{cid}/despesas", json={"descricao": "x", "valor": 10}).status_code == 422
    assert client.post("/api/campanhas/camp-nada/despesas", json={"descricao": "Tinta", "valor": 10}).status_code == 404
    assert client.get("/api/campanhas/camp-nada/prestacao-contas").status_code == 404


def test_arquivos_json_nao_guardam_doador_em_texto_puro(client, tmp_path):
    camp = _criar_campanha(client, meta=9000.0).json()["campanha"]
    cid = camp["id"]
    client.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 75.0, "doador": "Segredo da Silva"})

    for nome in ("campanhas.json", "doacoes.json", "despesas.json"):
        assert (tmp_path / nome).exists()

    bruto = (tmp_path / "doacoes.json").read_text(encoding="utf-8")
    assert "Segredo" not in bruto
    doacoes = json.loads(bruto)
    nova = next(d for d in doacoes if d["campanhaId"] == cid)
    assert nova["doadorCriptografado"].startswith("enc:v1:")
    assert nova["doadorPseudonimo"].startswith("Doador #")


def test_funcoes_de_seguranca_simulada():
    cifrado = criptografar_simulado("Maria da Silva")
    assert cifrado.startswith("enc:v1:")
    assert "Maria" not in cifrado
    assert descriptografar_simulado(cifrado) == "Maria da Silva"
    assert criptografar_simulado("Maria da Silva") != criptografar_simulado("João da Silva")
    assert pseudonimizar("Maria da Silva") == pseudonimizar(" maria   da silva ")
    assert pseudonimizar("Maria da Silva") != pseudonimizar("João da Silva")
    with pytest.raises(ValueError):
        descriptografar_simulado("texto-qualquer")


def test_persistencia_entre_instancias(tmp_path):
    with TestClient(create_app(tmp_path)) as c1:
        cid = _criar_campanha(c1, meta=500.0).json()["campanha"]["id"]
        c1.post(f"/api/campanhas/{cid}/doacoes", json={"valor": 125.0, "doador": "Doador Persistente"})

    with TestClient(create_app(tmp_path)) as c2:
        r = c2.get(f"/api/campanhas/{cid}")
        assert r.status_code == 200
        assert r.json()["campanha"]["arrecadado"] == 125.0
        assert len(r.json()["doacoes"]) == 1
        # Não deve re-semear ao reiniciar.
        assert c2.get("/api/campanhas").json()["total"] == 5
