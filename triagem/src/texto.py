import re
import unicodedata

VAZIAS = frozenset(
    "a o as os e de da do das dos em no na nos nas um uma uns umas que com para pra por pelo pela "
    "ao aos se me meu minha seu sua eu ele ela isso esse essa este esta ja foi ser sao tem ter "
    "mais muito quando como qual ou mas".split()
)


def normalizar(texto):
    decomposto = unicodedata.normalize("NFD", texto.lower())
    return "".join(c for c in decomposto if not unicodedata.combining(c))


def radical(palavra):
    if len(palavra) > 4 and palavra.endswith(("oes", "aes")):
        return palavra[:-3] + "ao"
    if len(palavra) > 4 and palavra.endswith("s"):
        return palavra[:-1]
    return palavra


def atributos(texto):
    palavras = [radical(p) for p in re.findall(r"[a-z0-9]+", normalizar(texto)) if p not in VAZIAS]
    saida = [f"p:{p}" for p in palavras]
    saida += [f"b:{a} {b}" for a, b in zip(palavras, palavras[1:], strict=False)]
    for palavra in palavras:
        borda = f" {palavra} "
        for n in (3, 4, 5):
            saida += [f"c:{borda[i : i + n]}" for i in range(len(borda) - n + 1)]
    return saida
