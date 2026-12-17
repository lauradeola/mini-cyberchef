(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  // Cada operação diz quais controles mostra e como processa o texto.
  const OPERACOES = [
    {
      id: 'base64',
      grupo: 'Codificação',
      nome: 'Base64',
      desc: 'Representa bytes usando 64 caracteres de texto. É só uma codificação, não protege nada.',
      modo: true,
      exemplo: 'Olá, mundo! Isto é um teste.',
      processar: (t, e) =>
        e.modo === 'codificar' ? Cripto.base64Codificar(t) : Cripto.base64Decodificar(t),
    },
    {
      id: 'hex',
      grupo: 'Codificação',
      nome: 'Hexadecimal',
      desc: 'Mostra cada byte do texto como dois dígitos hexadecimais.',
      modo: true,
      exemplo: 'Mini CyberChef',
      processar: (t, e) =>
        e.modo === 'codificar' ? Cripto.hexCodificar(t) : Cripto.hexDecodificar(t),
    },
    {
      id: 'url',
      grupo: 'Codificação',
      nome: 'URL',
      desc: 'Troca caracteres especiais por sequências %XX para poderem ir dentro de um endereço.',
      modo: true,
      exemplo: 'busca=segurança & redes',
      processar: (t, e) =>
        e.modo === 'codificar' ? Cripto.urlCodificar(t) : Cripto.urlDecodificar(t),
    },
    {
      id: 'cesar',
      grupo: 'Cifras',
      nome: 'César',
      desc: 'Desloca cada letra N posições no alfabeto. ROT13 é o caso com deslocamento 13. Ao decodificar, dá para testar todos os deslocamentos de uma vez.',
      modo: true,
      deslocamento: true,
      todos: true,
      exemplo: 'Ataque ao amanhecer',
      processar: (t, e) => {
        if (e.modo === 'decodificar' && e.todos) return Cripto.cesarTodos(t);
        return Cripto.cesar(t, e.deslocamento, e.modo === 'decodificar');
      },
    },
    {
      id: 'vigenere',
      grupo: 'Cifras',
      nome: 'Vigenère',
      desc: 'Como a César, mas o deslocamento muda a cada letra, seguindo as letras de uma chave.',
      modo: true,
      chave: true,
      exemplo: 'Ataque ao amanhecer',
      chaveExemplo: 'limao',
      processar: (t, e) => Cripto.vigenere(t, e.chave, e.modo === 'decodificar'),
    },
    {
      id: 'hashes',
      grupo: 'Hashes',
      nome: 'Hashes',
      desc: 'Gera a impressão digital do texto. Não dá para voltar ao original a partir dela. MD5 e SHA-1 estão aqui para estudo, não são mais seguros para senhas.',
      exemplo: 'abc',
      processar: async (t) => {
        const h = await Cripto.hashes(t);
        return Object.entries(h)
          .map(([nome, valor]) => `${nome.padEnd(8)}${valor}`)
          .join('\n');
      },
    },
  ];

  const estado = {
    operacao: OPERACOES[0],
    modo: 'codificar',
    deslocamento: 3,
    chave: '',
    todos: false,
  };

  const entrada = $('entrada');
  const saida = $('saida');
  let versao = 0; // evita que uma resposta antiga (assíncrona) sobrescreva uma mais nova

  async function atualizar() {
    const minha = ++versao;
    let texto = '';
    let erro = false;

    if (entrada.value !== '') {
      try {
        texto = await estado.operacao.processar(entrada.value, estado);
      } catch (e) {
        texto = e.message || 'Não foi possível processar a entrada.';
        erro = true;
      }
    }
    if (minha !== versao) return;

    saida.textContent = texto;
    saida.dataset.estado = erro ? 'erro' : 'ok';
  }

  function mostrarControles() {
    const op = estado.operacao;
    $('grupo-modo').hidden = !op.modo;
    $('campo-deslocamento').hidden = !op.deslocamento;
    $('campo-chave').hidden = !op.chave;
    $('campo-todos').hidden = !(op.todos && estado.modo === 'decodificar');
    $('controles').hidden = !(op.modo || op.deslocamento || op.chave);
  }

  function selecionar(id) {
    estado.operacao = OPERACOES.find((o) => o.id === id);
    document.querySelectorAll('#ops button').forEach((b) => {
      b.setAttribute('aria-current', String(b.dataset.id === id));
    });
    $('titulo-op').textContent = estado.operacao.nome;
    $('desc-op').textContent = estado.operacao.desc;
    mostrarControles();
    atualizar();
  }

  function montarMenu() {
    const menu = $('ops');
    [...new Set(OPERACOES.map((o) => o.grupo))].forEach((grupo) => {
      const bloco = document.createElement('div');
      bloco.className = 'grupo';
      const titulo = document.createElement('p');
      titulo.className = 'grupo-titulo';
      titulo.textContent = grupo;
      bloco.append(titulo);
      OPERACOES.filter((o) => o.grupo === grupo).forEach((o) => {
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.textContent = o.nome;
        botao.dataset.id = o.id;
        botao.addEventListener('click', () => selecionar(o.id));
        bloco.append(botao);
      });
      menu.append(bloco);
    });
  }

  function definirModo(modo) {
    estado.modo = modo;
    document.querySelectorAll('#grupo-modo button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.modo === modo));
    });
    mostrarControles();
    atualizar();
  }

  let temporizadorAviso;
  function avisar(botao, mensagem) {
    const original = botao.dataset.original || botao.textContent;
    botao.dataset.original = original;
    botao.textContent = mensagem;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => {
      botao.textContent = original;
    }, 1500);
  }

  async function copiar() {
    const texto = saida.textContent;
    if (!texto) return;
    try {
      await navigator.clipboard.writeText(texto);
      avisar($('copiar'), 'Copiado');
    } catch {
      avisar($('copiar'), 'Não foi possível copiar');
    }
  }

  function usarComoEntrada() {
    if (!saida.textContent || saida.dataset.estado === 'erro') return;
    entrada.value = saida.textContent;
    atualizar();
  }

  function inserirExemplo() {
    const op = estado.operacao;
    entrada.value = op.exemplo;
    if (op.chaveExemplo) {
      $('chave').value = op.chaveExemplo;
      estado.chave = op.chaveExemplo;
    }
    atualizar();
  }

  // ----- eventos -----
  montarMenu();
  entrada.addEventListener('input', atualizar);
  $('grupo-modo').addEventListener('click', (e) => {
    const botao = e.target.closest('button');
    if (botao) definirModo(botao.dataset.modo);
  });
  $('deslocamento').addEventListener('input', (e) => {
    const n = parseInt(e.target.value, 10);
    estado.deslocamento = Number.isFinite(n) ? n : 0;
    atualizar();
  });
  $('rot13').addEventListener('click', () => {
    $('deslocamento').value = 13;
    estado.deslocamento = 13;
    atualizar();
  });
  $('chave').addEventListener('input', (e) => {
    estado.chave = e.target.value;
    atualizar();
  });
  $('todos').addEventListener('change', (e) => {
    estado.todos = e.target.checked;
    atualizar();
  });
  $('copiar').addEventListener('click', copiar);
  $('usar').addEventListener('click', usarComoEntrada);
  $('exemplo').addEventListener('click', inserirExemplo);

  selecionar(OPERACOES[0].id);
})();
