# Triagem de chamados

Classifica mensagens de suporte por área, em Python. Recebe um CSV e devolve outro com a área, a confiança e o que precisa de revisão humana. Os exemplos são fictícios.

```mermaid
flowchart LR
  E[CSV em entrada/] --> L[Lambda]
  L --> A[Anonimização]
  A --> M[Modelo local]
  M -->|confiança alta| S[CSV e resumo em saida/]
  M -->|dúvida| G[Gemini, opcional]
  G --> R[Marcado para revisão]
  R --> S
```

## Resultado

O modelo é treinado com os 20 guias do Corpora e as 24 perguntas do conjunto de ajuste. As 26 perguntas de teste ficam fora do treino e da escolha dos parâmetros.

| Medida no conjunto de teste | Resultado |
|---|---|
| Área correta | 24 de 26 (92,3%) |
| Classificadas sem revisão | 18 de 26, todas corretas |
| Enviadas para revisão | 8 de 26, incluindo os 2 erros |

São poucas perguntas: uma vale 3,8 pontos, então o número é um indicativo. A segunda opinião do Gemini não entra nessa medição. Os detalhes estão em [`metricas.json`](metricas.json).

## Decisões

- **TF-IDF com regressão logística em vez de um LLM para tudo.** Roda em milissegundos, não custa por chamada e mostra a própria dúvida. O Gemini só recebe os casos incertos, já sem dados pessoais.
- **scikit-learn só no treino.** Os pesos vão para um JSON e a previsão usa Python puro, então a função na AWS não leva dependências.
- **Dúvida sempre passa por uma pessoa**, mesmo quando o Gemini responde.
- **Permissão mínima.** A função só lê `entrada/` e só escreve em `saida/`. Os arquivos somem em 7 dias.

## Rodar no computador

```bash
cd triagem
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
python treinar.py
pytest
```

Se os guias mudarem, atualize os dados antes de treinar: `cd web && npx tsx scripts/exportar-guias.ts`.

## Publicar na AWS

Antes, ative MFA na conta e crie um orçamento com alerta em **Billing > Budgets**. Depois, abra o **CloudShell** no console da AWS:

```bash
git clone --depth 1 https://github.com/anac-borba/Corpora.git
cd Corpora/triagem
sam deploy --stack-name corpora-triagem --resolve-s3 --capabilities CAPABILITY_IAM
```

Para testar:

```bash
BALDE=$(aws cloudformation describe-stacks --stack-name corpora-triagem --query "Stacks[0].Outputs[0].OutputValue" --output text)
aws s3 cp exemplos/chamados.csv "s3://$BALDE/entrada/chamados.csv"
sleep 15
aws s3 cp "s3://$BALDE/saida/chamados.csv" -
aws logs tail /aws/lambda/corpora-triagem
```

Para apagar tudo:

```bash
aws s3 rm "s3://$BALDE" --recursive
sam delete --stack-name corpora-triagem
```

O Gemini é opcional: acrescente `--parameter-overrides GeminiChave=SUA_CHAVE` ao `sam deploy`. Na camada gratuita, o Google pode usar o conteúdo enviado, então use só dados fictícios.
