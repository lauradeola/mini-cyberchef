// Rode com: node testes.js
const assert = require('node:assert/strict');

if (!globalThis.crypto) globalThis.crypto = require('node:crypto').webcrypto;
const Cripto = require('./cripto.js');

const testes = [];
const teste = (nome, fn) => testes.push({ nome, fn });

teste('Base64 codifica e decodifica', () => {
  assert.equal(Cripto.base64Codificar('Hello'), 'SGVsbG8=');
  assert.equal(Cripto.base64Decodificar('SGVsbG8='), 'Hello');
});

teste('Base64 preserva acentos e emojis (UTF-8)', () => {
  const original = 'Olá, segurança! 🔐';
  assert.equal(Cripto.base64Decodificar(Cripto.base64Codificar(original)), original);
});

teste('Base64 rejeita entrada inválida', () => {
  assert.throws(() => Cripto.base64Decodificar('###'), /inválida/);
});

teste('Hex codifica e decodifica', () => {
  assert.equal(Cripto.hexCodificar('Hi'), '48 69');
  assert.equal(Cripto.hexDecodificar('48 69'), 'Hi');
  assert.equal(Cripto.hexDecodificar('0x48,0x69'), 'Hi');
  assert.equal(Cripto.hexDecodificar('\\x48\\x69'), 'Hi');
});

teste('Hex rejeita entradas inválidas', () => {
  assert.throws(() => Cripto.hexDecodificar('4'), /ímpar/);
  assert.throws(() => Cripto.hexDecodificar('zz'), /inválido/);
});

teste('URL codifica e decodifica', () => {
  assert.equal(Cripto.urlCodificar('a b&c=ç'), 'a%20b%26c%3D%C3%A7');
  assert.equal(Cripto.urlDecodificar('a%20b%26c%3D%C3%A7'), 'a b&c=ç');
  assert.throws(() => Cripto.urlDecodificar('%E0%A4%A'), /inválido/);
});

teste('César desloca só letras ASCII', () => {
  assert.equal(Cripto.cesar('Hello, World!', 3), 'Khoor, Zruog!');
  assert.equal(Cripto.cesar('Khoor, Zruog!', 3, true), 'Hello, World!');
  assert.equal(Cripto.cesar('ação 123', 1), 'bçãp 123');
});

teste('ROT13 é a própria inversa', () => {
  const texto = 'Mini CyberChef';
  assert.equal(Cripto.cesar(Cripto.cesar(texto, 13), 13), texto);
});

teste('César força bruta inclui a resposta certa', () => {
  const cifrado = Cripto.cesar('ataque ao amanhecer', 7);
  assert.ok(Cripto.cesarTodos(cifrado).includes('ataque ao amanhecer'));
});

teste('Vigenère (exemplo clássico da Wikipédia)', () => {
  assert.equal(Cripto.vigenere('ATTACKATDAWN', 'LEMON'), 'LXFOPVEFRNHR');
  assert.equal(Cripto.vigenere('LXFOPVEFRNHR', 'LEMON', true), 'ATTACKATDAWN');
});

teste('Vigenère mantém caixa e pontuação, e a chave só avança em letras', () => {
  const cifrado = Cripto.vigenere('Ataque ao amanhecer!', 'limao');
  assert.equal(Cripto.vigenere(cifrado, 'limao', true), 'Ataque ao amanhecer!');
});

teste('Vigenère exige chave com letras', () => {
  assert.throws(() => Cripto.vigenere('abc', '123'), /chave/);
});

teste('MD5 bate com vetores de teste conhecidos', () => {
  const enc = new TextEncoder();
  assert.equal(Cripto.md5(enc.encode('')), 'd41d8cd98f00b204e9800998ecf8427e');
  assert.equal(Cripto.md5(enc.encode('abc')), '900150983cd24fb0d6963f7d28e17f72');
  assert.equal(
    Cripto.md5(enc.encode('The quick brown fox jumps over the lazy dog')),
    '9e107d9d372bb6826bd81d3542a419d6'
  );
  // textos com 55, 56 e 64 bytes testam as bordas do preenchimento (padding)
  assert.equal(Cripto.md5(enc.encode('a'.repeat(55))), 'ef1772b6dff9a122358552954ad0df65');
  assert.equal(Cripto.md5(enc.encode('a'.repeat(56))), '3b0c8ac703f828b04c6c197006d17218');
  assert.equal(Cripto.md5(enc.encode('a'.repeat(64))), '014842d480b571495a4a0363793f7367');
});

teste('SHA-1, SHA-256 e SHA-512 de "abc"', async () => {
  const h = await Cripto.hashes('abc');
  assert.equal(h.MD5, '900150983cd24fb0d6963f7d28e17f72');
  assert.equal(h['SHA-1'], 'a9993e364706816aba3e25717850c26c9cd0d89d');
  assert.equal(h['SHA-256'], 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.ok(h['SHA-512'].startsWith('ddaf35a193617abacc417349ae204131'));
});

(async () => {
  let falhas = 0;
  for (const { nome, fn } of testes) {
    try {
      await fn();
      console.log(`ok     ${nome}`);
    } catch (erro) {
      falhas++;
      console.log(`FALHOU ${nome}\n       ${erro.message}`);
    }
  }
  console.log(`\n${testes.length - falhas}/${testes.length} testes passaram`);
  process.exit(falhas ? 1 : 0);
})();
