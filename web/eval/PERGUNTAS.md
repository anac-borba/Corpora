# Perguntas escritas por outras pessoas

Todas as perguntas de teste daqui saíram do próprio projeto. Quem escreve a pergunta sabendo o que está no guia tende a usar as mesmas palavras, e a nota sai melhor do que seria. Perguntas de quem nunca viu os guias mostram o acerto de verdade.

## O que mandar para a pessoa

> Oi! Estou testando a busca de um projeto meu e preciso de perguntas escritas por gente de fora. Leva uns 5 minutos.
>
> Imagine que você trabalha numa clínica veterinária e usa um sistema para agenda, vendas, notas fiscais e atendimento. Escreva como escreveria no WhatsApp do suporte, sem caprichar, sobre estas situações:
>
> 1. A nota fiscal foi recusada porque o número já existia.
> 2. Um boleto vencido ficou mais caro.
> 3. O celular não avisa quando marcam consulta.
> 4. Você atendeu numa fazenda sem internet e o registro sumiu.
> 5. Dois animais ficaram no mesmo horário.
> 6. O sistema não deixou vender um remédio.
> 7. Uma funcionária não consegue entrar.
> 8. Qualquer problema que você ache que um sistema desses teria e que não está nesta lista.
>
> Não precisa colocar nome de ninguém. Pode me mandar tudo numa mensagem só.

Dez pessoas já dão umas 70 perguntas com guia e 10 sem.

## Como entram na avaliação

1. As situações 1 a 7 vão para `cases.json`, com `"split": "pessoas"` e o guia certo, nesta ordem: `nfe-duplicidade`, `fin-boleto-juros`, `app-notificacoes`, `app-sincronizacao`, `age-horario-duplo`, `est-lote-vencido`, `perm-nova-senha`.
2. A 8 vai para `fora.json`, com `"split": "teste"`, se nenhum guia responder. Se algum responder, vai para `cases.json`.
3. Tire nomes, telefones e qualquer dado de pessoas antes de salvar.
4. Rode `npm run eval`. O conjunto aparece como "Outras pessoas" no relatório.

Não use essas perguntas para escolher sinônimo, peso ou limite. Se usar uma vez, elas deixam de ser teste.
