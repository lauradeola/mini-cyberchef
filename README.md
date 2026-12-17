# Mini CyberChef

Ferramenta web para codificar, decifrar e gerar hashes direto no navegador, inspirada no [CyberChef](https://gchq.github.io/CyberChef/). Feita com HTML, CSS e JavaScript puro, sem bibliotecas e sem build. Nada do que você digita sai da sua máquina.

## O que ela faz

| Operação | Codificar | Decodificar | Observações |
|---|---|---|---|
| Base64 | sim | sim | UTF-8 seguro (acentos e emojis); aceita a variante URL-safe |
| Hexadecimal | sim | sim | aceita `48 69`, `0x48,0x69` e `\x48\x69` |
| URL | sim | sim | percent-encoding |
| César | sim | sim | deslocamento 1-25, atalho ROT13 e **força bruta** dos 25 deslocamentos |
| Vigenère | sim | sim | preserva caixa e pontuação; a chave só avança em letras |
| Hashes | — | — | MD5, SHA-1, SHA-256 e SHA-512 de uma vez |

Também tem **Inserir exemplo**, **Copiar** e **Usar como entrada**, que leva a saída para a entrada e permite encadear operações (por exemplo, Base64 e depois Hex).

## Como rodar

Abra o `index.html` no navegador, ou use a extensão Live Server no VS Code. Não precisa instalar nada.

> Os hashes SHA usam a Web Crypto API, que exige um contexto seguro: `https`, `localhost` ou abrir o arquivo localmente. No GitHub Pages funciona normalmente.

## Estrutura

```
mini-cyberchef/
├── index.html   estrutura da página
├── style.css    visual
├── app.js       interface: menu, estado e atualização da saída
├── cripto.js    funções puras (sem DOM), reutilizáveis e testáveis
└── testes.js    testes automáticos
```

A separação entre `cripto.js` (lógica) e `app.js` (interface) foi proposital: as funções não dependem do navegador, então dá para testá-las no Node.

## Testes

Com o Node instalado:

```bash
node testes.js
```

Os testes usam vetores conhecidos, como `MD5("abc") = 900150983cd24fb0d6963f7d28e17f72` e o exemplo clássico da cifra de Vigenère (`ATTACKATDAWN` com a chave `LEMON` vira `LXFOPVEFRNHR`).

## Decisões técnicas

- **MD5 implementado à mão.** A Web Crypto API não oferece MD5 por ele ser considerado inseguro. Como o objetivo aqui é estudo e CTF, ele foi escrito manualmente e validado contra vetores de teste, incluindo as bordas do preenchimento (55, 56 e 64 bytes).
- **UTF-8 em Base64 e Hex.** `btoa` sozinho quebra com acentos. O texto é convertido em bytes com `TextEncoder` antes de codificar.
- **Cifras clássicas só em A-Z.** Letras acentuadas, números e símbolos passam sem alteração.
- **Respostas assíncronas em ordem.** Os hashes são assíncronos; um contador de versão evita que uma resposta antiga sobrescreva uma mais nova enquanto você digita.

## Aviso

Base64, hex e cifras clássicas não protegem informação de verdade, e MD5 e SHA-1 não servem mais para guardar senhas. Use a ferramenta para estudo e desafios de CTF.

## Ideias para evoluir

- Mais operações: binário, Morse, XOR com chave, ROT47
- "Receitas" encadeadas salvas como lista de passos
- Detecção automática do tipo de codificação
- Análise de frequência de letras para quebrar César e Vigenère

## Tecnologias

HTML5, CSS3 e JavaScript (ES2020).
# mini-cyberchef
