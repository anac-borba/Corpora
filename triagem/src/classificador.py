import json
import math
from collections import Counter
from pathlib import Path

from texto import atributos

MODELO = Path(__file__).with_name("modelo.json")


class Classificador:
    def __init__(self, modelo):
        self.areas = modelo["areas"]
        self.limiar = modelo["limiar"]
        self.vocabulario = modelo["vocabulario"]
        self.interceptos = modelo["interceptos"]

    @classmethod
    def carregar(cls, caminho=MODELO):
        return cls(json.loads(Path(caminho).read_text(encoding="utf-8")))

    def probabilidades(self, texto):
        contagem = Counter(a for a in atributos(texto) if a in self.vocabulario)
        pesos = {a: (1 + math.log(n)) * self.vocabulario[a][0] for a, n in contagem.items()}
        norma = math.sqrt(sum(p * p for p in pesos.values())) or 1
        notas = list(self.interceptos)
        for atributo, peso in pesos.items():
            for i, coeficiente in enumerate(self.vocabulario[atributo][1]):
                notas[i] += peso / norma * coeficiente
        maior = max(notas)
        exponenciais = [math.exp(n - maior) for n in notas]
        total = sum(exponenciais)
        return {area: e / total for area, e in zip(self.areas, exponenciais, strict=True)}

    def classificar(self, texto):
        probabilidades = self.probabilidades(texto)
        area = max(probabilidades, key=probabilidades.get)
        return area, probabilidades[area]
