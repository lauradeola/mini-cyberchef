/* Funções puras do Mini CyberChef: não dependem do DOM, então podem ser testadas no Node. */
const Cripto = (() => {
  const codificador = new TextEncoder();
  const decodificador = new TextDecoder('utf-8', { fatal: true });

  const paraHex = (bytes, separador = '') =>
    Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(separador);

  const ERRO_NAO_TEXTO = 'O resultado não é um texto UTF-8 válido (pode ser um dado binário).';

  function bytesParaTexto(bytes) {
    try {
      return decodificador.decode(bytes);
    } catch {
      throw new Error(ERRO_NAO_TEXTO);
    }
  }

  /* ---------- Base64 ---------- */

  function base64Codificar(texto) {
    let binario = '';
    codificador.encode(texto).forEach((b) => {
      binario += String.fromCharCode(b);
    });
    return btoa(binario);
  }

  function base64Decodificar(texto) {
    // aceita também a variante "URL-safe" (- e _) e ignora espaços e quebras de linha
    const limpo = texto.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    let binario;
    try {
      binario = atob(limpo);
    } catch {
      throw new Error('Entrada Base64 inválida.');
    }
    const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
    return bytesParaTexto(bytes);
  }

  /* ---------- Hexadecimal ---------- */

  function hexCodificar(texto) {
    return paraHex(codificador.encode(texto), ' ');
  }

  function hexDecodificar(texto) {
    // ignora prefixos (0x, \x), espaços e separadores comuns
    const limpo = texto.replace(/0x|\\x|[\s,:;-]/gi, '');
    if (!/^[0-9a-f]*$/i.test(limpo)) {
      throw new Error('Hex inválido: use apenas os dígitos 0-9 e as letras a-f.');
    }
    if (limpo.length % 2 !== 0) {
      throw new Error('Hex inválido: quantidade ímpar de dígitos.');
    }
    const bytes = new Uint8Array(limpo.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(limpo.slice(i * 2, i * 2 + 2), 16);
    }
    return bytesParaTexto(bytes);
  }

  /* ---------- URL (percent-encoding) ---------- */

  function urlCodificar(texto) {
    return encodeURIComponent(texto);
  }

  function urlDecodificar(texto) {
    try {
      return decodeURIComponent(texto);
    } catch {
      throw new Error('Texto codificado de URL inválido.');
    }
  }

  /* ---------- Cifra de César ---------- */

  // Só desloca as letras A-Z e a-z. Acentos, números e símbolos ficam como estão.
  function deslocar(texto, n) {
    const k = ((n % 26) + 26) % 26;
    return texto.replace(/[A-Za-z]/g, (letra) => {
      const base = letra <= 'Z' ? 65 : 97;
      return String.fromCharCode(((letra.charCodeAt(0) - base + k) % 26) + base);
    });
  }

  function cesar(texto, deslocamento, decodificar = false) {
    return deslocar(texto, decodificar ? -deslocamento : deslocamento);
  }

  // Força bruta: testa os 25 deslocamentos possíveis. Útil em desafios de CTF.
  function cesarTodos(texto) {
    const linhas = [];
    for (let n = 1; n <= 25; n++) {
      linhas.push(`${String(n).padStart(2, '0')}  ${deslocar(texto, -n)}`);
    }
    return linhas.join('\n');
  }

  /* ---------- Cifra de Vigenère ---------- */

  function vigenere(texto, chave, decodificar = false) {
    const deslocamentos = [...chave]
      .filter((c) => /[A-Za-z]/.test(c))
      .map((c) => c.toLowerCase().charCodeAt(0) - 97);
    if (deslocamentos.length === 0) {
      throw new Error('A chave precisa ter pelo menos uma letra (A-Z).');
    }
    let i = 0; // a chave só avança quando o caractere é uma letra
    return texto.replace(/[A-Za-z]/g, (letra) => {
      const base = letra <= 'Z' ? 65 : 97;
      const d = deslocamentos[i++ % deslocamentos.length] * (decodificar ? -1 : 1);
      return String.fromCharCode((((letra.charCodeAt(0) - base + d) % 26) + 26) % 26 + base);
    });
  }

  /* ---------- Hashes ---------- */

  // MD5 não existe no Web Crypto (é considerado inseguro), então fica implementado à mão.
  function md5(bytes) {
    const K = new Uint32Array(64);
    for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0;
    const S = [
      7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
      5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
      4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
      6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
    ];

    const tamanho = bytes.length;
    const total = (((tamanho + 8) >>> 6) + 1) << 6;
    const buffer = new Uint8Array(total);
    buffer.set(bytes);
    buffer[tamanho] = 0x80;
    const visao = new DataView(buffer.buffer);
    const bits = tamanho * 8;
    visao.setUint32(total - 8, bits >>> 0, true);
    visao.setUint32(total - 4, Math.floor(bits / 2 ** 32), true);

    let a0 = 0x67452301;
    let b0 = 0xefcdab89;
    let c0 = 0x98badcfe;
    let d0 = 0x10325476;

    for (let desloc = 0; desloc < total; desloc += 64) {
      const M = new Uint32Array(16);
      for (let j = 0; j < 16; j++) M[j] = visao.getUint32(desloc + j * 4, true);
      let A = a0;
      let B = b0;
      let C = c0;
      let D = d0;
      for (let i = 0; i < 64; i++) {
        let F;
        let g;
        if (i < 16) {
          F = (B & C) | (~B & D);
          g = i;
        } else if (i < 32) {
          F = (D & B) | (~D & C);
          g = (5 * i + 1) % 16;
        } else if (i < 48) {
          F = B ^ C ^ D;
          g = (3 * i + 5) % 16;
        } else {
          F = C ^ (B | ~D);
          g = (7 * i) % 16;
        }
        F = (F + A + K[i] + M[g]) >>> 0;
        A = D;
        D = C;
        C = B;
        B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) >>> 0;
      }
      a0 = (a0 + A) >>> 0;
      b0 = (b0 + B) >>> 0;
      c0 = (c0 + C) >>> 0;
      d0 = (d0 + D) >>> 0;
    }

    const saida = new DataView(new ArrayBuffer(16));
    [a0, b0, c0, d0].forEach((v, i) => saida.setUint32(i * 4, v, true));
    return paraHex(new Uint8Array(saida.buffer));
  }

  async function digerir(algoritmo, bytes) {
    const subtle = globalThis.crypto && globalThis.crypto.subtle;
    if (!subtle) return 'indisponível (abra a página por https ou localhost)';
    return paraHex(new Uint8Array(await subtle.digest(algoritmo, bytes)));
  }

  async function hashes(texto) {
    const bytes = codificador.encode(texto);
    return {
      MD5: md5(bytes),
      'SHA-1': await digerir('SHA-1', bytes),
      'SHA-256': await digerir('SHA-256', bytes),
      'SHA-512': await digerir('SHA-512', bytes),
    };
  }

  return {
    base64Codificar,
    base64Decodificar,
    hexCodificar,
    hexDecodificar,
    urlCodificar,
    urlDecodificar,
    cesar,
    cesarTodos,
    vigenere,
    md5,
    hashes,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Cripto;
}
