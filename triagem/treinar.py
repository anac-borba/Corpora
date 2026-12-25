import json
import re
import sys
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss
from sklearn.pipeline import make_pipeline

RAIZ = Path(__file__).parent
sys.path.insert(0, str(RAIZ / "src"))

from classificador import Classificador  # noqa: E402
from texto import atributos  # noqa: E402

PARCELA_PARA_REVISAO = 0.1


def ler_json(caminho):
    return json.loads(caminho.read_text(encoding="utf-8"))


def exemplos_dos_guias(guias):
    for guia in guias:
        trechos = [guia["title"], guia["summary"], " ".join(guia["keywords"])]
        trechos += [t.strip() for t in re.split(r"^## .*$", guia["body"], flags=re.M) if t.strip()]
        for trecho in trechos:
            yield trecho, guia["area"]


def criar(c):
    return make_pipeline(
        TfidfVectorizer(analyzer=atributos, sublinear_tf=True),
        LogisticRegression(C=c, class_weight="balanced", max_iter=5000),
    )


def validar(c, textos, rotulos, indices):
    saida = []
    for i in indices:
        modelo = criar(c).fit(np.delete(textos, i), np.delete(rotulos, i))
        saida.append(modelo.predict_proba(textos[[i]])[0])
    return np.array(saida)


def main():
    base = ler_json(RAIZ / "dados" / "guias.json")
    area_do_guia = {g["id"]: g["area"] for g in base["guias"]}
    perguntas = ler_json(RAIZ.parent / "web" / "eval" / "cases.json")
    ajuste = [(p["q"], area_do_guia[p["expected"]]) for p in perguntas if p["split"] == "tune"]
    teste = [(p["q"], area_do_guia[p["expected"]]) for p in perguntas if p["split"] == "test"]

    exemplos = list(exemplos_dos_guias(base["guias"])) + ajuste
    textos = np.array([e[0] for e in exemplos])
    rotulos = np.array([e[1] for e in exemplos])
    indices = np.arange(len(exemplos) - len(ajuste), len(exemplos))
    areas = np.unique(rotulos)

    validacoes = {c: validar(c, textos, rotulos, indices) for c in (1, 3, 10, 30)}
    melhor = min(validacoes, key=lambda c: log_loss(rotulos[indices], validacoes[c], labels=areas))
    probabilidades = validacoes[melhor]
    acuracia_validacao = (areas[probabilidades.argmax(1)] == rotulos[indices]).mean()
    limiar = round(float(np.quantile(probabilidades.max(1), PARCELA_PARA_REVISAO)), 2)

    final = criar(melhor).fit(textos, rotulos)
    vetorizador, regressao = final.named_steps.values()
    modelo = {
        "areas": regressao.classes_.tolist(),
        "limiar": limiar,
        "interceptos": regressao.intercept_.round(5).tolist(),
        "vocabulario": {
            a: [round(float(vetorizador.idf_[i]), 5), regressao.coef_[:, i].round(4).tolist()]
            for a, i in sorted(vetorizador.vocabulary_.items())
        },
    }
    destino = RAIZ / "src" / "modelo.json"
    destino.write_text(json.dumps(modelo, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    classificador = Classificador.carregar(destino)
    previsoes = [(q, certa, *classificador.classificar(q)) for q, certa in teste]
    automaticas = [p for p in previsoes if p[3] >= limiar]
    metricas = {
        "exemplos_de_treino": len(exemplos),
        "perguntas_de_teste": len(teste),
        "c": melhor,
        "limiar": limiar,
        "acuracia_validacao": round(float(acuracia_validacao), 3),
        "acuracia_teste": round(sum(c == p for _, c, p, _ in previsoes) / len(teste), 3),
        "automaticas_teste": len(automaticas),
        "acertos_automaticas_teste": sum(c == p for _, c, p, _ in automaticas),
        "erros_teste": [
            {"pergunta": q, "certa": c, "prevista": p, "confianca": round(s, 2)} for q, c, p, s in previsoes if c != p
        ],
    }
    (RAIZ / "metricas.json").write_text(json.dumps(metricas, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(metricas, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
