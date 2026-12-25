import io
import json
from pathlib import Path

import boto3
import pytest
from moto import mock_aws

from anonimizar import anonimizar
from classificador import Classificador
from gemini import segunda_opiniao
from triagem import COLUNAS, classificador, escrever_csv, handler, ler_csv, triar

RAIZ = Path(__file__).parents[2]


@pytest.mark.parametrize(
    ("entrada", "esperado"),
    [
        (
            "CNPJ 12.345.678/0001-90, CPF 123.456.789-09, joao@empresa.com, (62) 99999-1234",
            "CNPJ [CNPJ], CPF [CPF], [e-mail], [telefone]",
        ),
        ("minha senha: Abc@123 não funciona", "minha senha [removida] não funciona"),
        ("a senha não funciona", "a senha não funciona"),
        ("chave 52261211111111000111550010000001231000000017", "chave [chave de acesso]"),
        ("cartão 4111 1111 1111 1111", "cartão [cartão]"),
        ("A nota 1234 foi recusada", "A nota 1234 foi recusada"),
    ],
)
def test_anonimiza(entrada, esperado):
    assert anonimizar(entrada) == esperado


def test_acerta_ao_menos_85_por_cento_no_conjunto_de_teste():
    guias = json.loads((RAIZ / "triagem/dados/guias.json").read_text(encoding="utf-8"))["guias"]
    areas = {g["id"]: g["area"] for g in guias}
    casos = json.loads((RAIZ / "web/eval/cases.json").read_text(encoding="utf-8"))
    teste = [c for c in casos if c["split"] == "test"]
    modelo = Classificador.carregar()
    acertos = sum(modelo.classificar(c["q"])[0] == areas[c["expected"]] for c in teste)
    assert acertos / len(teste) >= 0.85


def test_mensagem_sem_assunto_vai_para_revisao():
    assert next(triar([{"id": "1", "mensagem": "Bom dia, tudo bem?"}]))["revisar"] == "sim"


def test_gemini_so_recebe_duvidas_e_texto_anonimizado():
    recebidas = []

    def consultar(texto, areas, chave):
        recebidas.append(texto)
        return "chat"

    linhas = [
        {"id": "1", "mensagem": "as fotos estão pretas no iphone"},
        {"id": "2", "mensagem": "me liga (62) 99999-1234"},
    ]
    resultado = list(triar(linhas, "chave", consultar))
    assert recebidas == ["me liga [telefone]"]
    assert [r["origem"] for r in resultado] == ["modelo", "gemini"]
    assert resultado[1]["revisar"] == "sim"


def test_falha_do_gemini_nao_para_a_triagem():
    def consultar(*_):
        raise TimeoutError

    assert next(triar([{"mensagem": "bom dia"}], "chave", consultar))["origem"] == "modelo"


def test_gemini_recusa_area_desconhecida():
    texto = json.dumps({"area": "outra"})
    corpo = json.dumps({"candidates": [{"content": {"parts": [{"text": texto}]}}]}).encode()
    with pytest.raises(ValueError, match="desconhecida"):
        segunda_opiniao("oi", classificador.areas, "chave", lambda *_, **__: io.BytesIO(corpo))


def test_planilha_nao_executa_formula():
    linha = next(triar([{"id": "=1+1", "mensagem": "=HYPERLINK() boleto"}]))
    assert linha["id"].startswith("'=") and linha["mensagem"].startswith("'=")


def test_csv_sem_coluna_mensagem():
    with pytest.raises(ValueError, match="mensagem"):
        ler_csv(b"id,texto\n1,oi\n")


def test_fluxo_completo_no_s3(monkeypatch):
    for nome in ("AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"):
        monkeypatch.setenv(nome, "teste")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-east-1")
    monkeypatch.delenv("GEMINI_CHAVE", raising=False)
    with mock_aws():
        s3 = boto3.client("s3")
        s3.create_bucket(Bucket="balde")
        exemplo = (RAIZ / "triagem/exemplos/chamados.csv").read_bytes()
        s3.put_object(Bucket="balde", Key="entrada/meus chamados.csv", Body=exemplo)
        evento = {"Records": [{"s3": {"bucket": {"name": "balde"}, "object": {"key": "entrada/meus+chamados.csv"}}}]}
        resumo = handler(evento, None)[0]
        saida = s3.get_object(Bucket="balde", Key="saida/meus chamados.csv")["Body"].read()
        s3.head_object(Bucket="balde", Key="saida/meus chamados.resumo.json")
    linhas = ler_csv(saida)
    assert resumo["total"] == len(linhas) == 6
    assert b"99999-1234" not in saida
    assert [linha["area"] for linha in linhas[:5]] == ["nf", "financeiro", "app", "chat", "permissoes"]
    assert escrever_csv(linhas) == saida
    assert list(linhas[0]) == COLUNAS
