import re

LETRA = r"[^\W\d_]"
NUM = re.ASCII


def _digitos(texto):
    return re.sub(r"[^0-9]", "", texto)


def _luhn(numero):
    soma = 0
    for i, c in enumerate(reversed(numero)):
        d = int(c)
        if i % 2:
            d = d * 2 - 9 if d * 2 > 9 else d * 2
        soma += d
    return soma % 10 == 0


def _cnpj_valido(cnpj):
    valores = [ord(c) - 48 for c in cnpj.upper()]

    def verificador(n):
        resto = sum(valores[n - 1 - i] * (2 + i % 8) for i in range(n)) % 11
        return 0 if resto < 2 else 11 - resto

    return valores[12] == verificador(12) and valores[13] == verificador(13)


def _chave(achado):
    n = len(_digitos(achado))
    return "[chave de acesso]" if n == 44 else "[linha digitável]" if n >= 47 else achado


NUMEROS = [
    (re.compile(r"(?<!\d)\d(?:[\s.-]{0,2}\d){43,47}(?!\d)", NUM), _chave),
    (re.compile(r"(?<!\d)(?:\d{4}[\s.-]?){3}\d{4}(?!\d)", NUM), lambda t: "[cartão]" if _luhn(_digitos(t)) else t),
    (re.compile(r"(?<!\d)\d{2}[.\s]?\d{3}[.\s]?\d{3}\s?/?\s?\d{4}\s?-?\s?\d{2}(?!\d)", NUM), lambda t: "[CNPJ]"),
    (
        re.compile(r"(?<![a-z\d])[a-z\d]{2}\.[a-z\d]{3}\.[a-z\d]{3}\s?/\s?[a-z\d]{4}\s?-\s?\d{2}(?!\d)", NUM | re.I),
        lambda t: "[CNPJ]",
    ),
    (
        re.compile(r"(?<![a-z\d])[a-z\d]{12}\d{2}(?![a-z\d])", NUM | re.I),
        lambda t: "[CNPJ]" if _cnpj_valido(t) else t,
    ),
    (re.compile(r"(?<!\d)\d{3}[.\s]?\d{3}[.\s]?\d{3}\s?-?\s?\d{2}(?!\d)", NUM), lambda t: "[CPF]"),
    (re.compile(r"(?<!\d)0[3589]00[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)", NUM), lambda t: "[telefone]"),
    (
        re.compile(r"(?<!\d)(?:\+?55[\s-]?)?\(?0?[1-9]\d\)?[\s-]?(?:9[\s.]?)?\d{4}[\s.-]?\d{4}(?!\d)", NUM),
        lambda t: "[telefone]",
    ),
    (
        re.compile(r"(?<!\d)(?:9[\s.]?\d{4}[\s.-]|(?!(?:19|20)\d\d)[2-5]\d{3}-)\d{4}(?!\d)", NUM),
        lambda t: "[telefone]",
    ),
]

EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]*\w")
SENHA = re.compile(rf"(?<!{LETRA})(?<!\d)(senhas?|password|pin)(?!{LETRA}|\d)((?:(?![.?!]\s)[^\n]){{0,100}})", re.I)
NAO_E_SENHA = re.compile(
    r"^(?:a|o|as|os|um|uma|que|de|do|da|e|ou|se|por|para|pra|n[aã]o|nem|j[aá]|ainda|s[oó]|muito|sempre|"
    r"diferente|igual|mesma|nova|antiga|atual|fraca|forte|curta|longa|obrigat[oó]ria|inv[aá]lida|"
    r"incorreta|errada|correta|certa|v[aá]lida)$",
    re.I,
)
ANTES_DE_CODIGO = re.compile(r"^(?:erro|c[oó]digo|os|nota|vers[aã]o|tarefa|pedido|n[º°o.]*)$", re.I)
PARTES = re.compile(r"""^(["'“(]*)(.*?)([,;)"'”.]*)$""")
SIMBOLO = re.compile(r"[^\W_][@#$%&*!]|[@#$%&*!][^\W_]")


def _tirar_senhas(achado):
    palavra, resto = achado.groups()
    direto = bool(re.match(r"\s*[:=]", resto))
    if direto:
        resto = re.sub(r"^\s*[:=]\s*", " ", resto)
    anterior = ""

    def trocar(pedaco):
        nonlocal anterior, direto
        abre, miolo, fecha = PARTES.match(pedaco.group()).groups()
        codigo = ANTES_DE_CODIGO.match(anterior) or re.match(r"\d{1,2}[/:h]\d", miolo)
        parece = (
            len(miolo) >= 4
            and not codigo
            and not miolo.startswith("[")
            and (re.search(r"\d", miolo) or SIMBOLO.search(miolo))
        )
        informada = direto and miolo and not NAO_E_SENHA.match(miolo) and not miolo.startswith("[")
        direto = bool(re.fullmatch(r"é|eh|=|:", miolo, re.I) or re.search(r"[:=]$", miolo))
        anterior = miolo
        return f"{abre}[removida]{fecha}" if parece or informada else pedaco.group()

    return palavra + re.sub(r"\S+", trocar, resto)


def anonimizar(texto):
    texto = EMAIL.sub("[e-mail]", texto)
    texto = SENHA.sub(_tirar_senhas, texto)
    for padrao, trocar in NUMEROS:
        texto = padrao.sub(lambda m, trocar=trocar: trocar(m.group()), texto)
    return texto
