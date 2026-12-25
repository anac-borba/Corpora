import csv
import io
import json
import logging
import os
from collections import Counter
from urllib.parse import unquote_plus

from anonimizar import anonimizar
from classificador import Classificador
from gemini import segunda_opiniao

LIMITE_BYTES = 1_000_000
LIMITE_LINHAS = 2_000
LIMITE_GEMINI = 20
COLUNAS = ["id", "mensagem", "area", "confianca", "origem", "revisar"]

registro = logging.getLogger()
registro.setLevel(logging.INFO)
classificador = Classificador.carregar()


def proteger_formula(texto):
    return "'" + texto if texto.startswith(("=", "+", "-", "@", "\t", "\r")) else texto


def triar(linhas, chave_gemini="", consultar=segunda_opiniao):
    consultas = 0
    for linha in linhas:
        mensagem = anonimizar((linha.get("mensagem") or "").strip())
        if not mensagem:
            continue
        area, confianca = classificador.classificar(mensagem)
        origem = "modelo"
        if confianca < classificador.limiar and chave_gemini and consultas < LIMITE_GEMINI:
            consultas += 1
            try:
                area = consultar(mensagem, classificador.areas, chave_gemini)
                origem = "gemini"
            except Exception as erro:
                registro.warning("Gemini indisponível: %s", type(erro).__name__)
        yield {
            "id": proteger_formula(anonimizar(linha.get("id") or "")),
            "mensagem": proteger_formula(mensagem),
            "area": area,
            "confianca": f"{confianca:.2f}",
            "origem": origem,
            "revisar": "sim" if confianca < classificador.limiar else "nao",
        }


def ler_csv(conteudo):
    leitor = csv.DictReader(io.StringIO(conteudo.decode("utf-8-sig")))
    if "mensagem" not in (leitor.fieldnames or []):
        raise ValueError("O CSV precisa da coluna mensagem")
    linhas = list(leitor)
    if len(linhas) > LIMITE_LINHAS:
        raise ValueError(f"O CSV passa de {LIMITE_LINHAS} linhas")
    return linhas


def escrever_csv(linhas):
    saida = io.StringIO()
    escritor = csv.DictWriter(saida, COLUNAS, lineterminator="\n")
    escritor.writeheader()
    escritor.writerows(linhas)
    return saida.getvalue().encode("utf-8-sig")


def resumir(linhas):
    return {
        "total": len(linhas),
        "para_revisar": sum(linha["revisar"] == "sim" for linha in linhas),
        "por_area": dict(Counter(linha["area"] for linha in linhas).most_common()),
    }


def processar(s3, balde, chave):
    objeto = s3.get_object(Bucket=balde, Key=chave)
    if objeto["ContentLength"] > LIMITE_BYTES:
        raise ValueError("O CSV passa de 1 MB")
    linhas = list(triar(ler_csv(objeto["Body"].read()), os.environ.get("GEMINI_CHAVE", "")))
    resumo = resumir(linhas)
    nome = "saida/" + chave.removeprefix("entrada/").removesuffix(".csv")
    s3.put_object(Bucket=balde, Key=f"{nome}.csv", Body=escrever_csv(linhas), ContentType="text/csv; charset=utf-8")
    s3.put_object(
        Bucket=balde,
        Key=f"{nome}.resumo.json",
        Body=json.dumps(resumo, ensure_ascii=False, indent=2).encode(),
        ContentType="application/json",
    )
    registro.info("Triagem concluída: %s", json.dumps(resumo))
    return resumo


def handler(evento, contexto):
    import boto3

    s3 = boto3.client("s3")
    return [processar(s3, r["s3"]["bucket"]["name"], unquote_plus(r["s3"]["object"]["key"])) for r in evento["Records"]]
