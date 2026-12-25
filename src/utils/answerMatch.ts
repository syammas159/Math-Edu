const UNIT_WORDS: Record<string, number> = {
  nol: 0,
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
};

const EXACT_NUMBER_WORDS: Record<string, number> = {
  ...UNIT_WORDS,
  sepuluh: 10,
  sebelas: 11,
  duabelas: 12,
  tigabelas: 13,
  empatbelas: 14,
  limabelas: 15,
  enambelas: 16,
  tujuhbelas: 17,
  delapanbelas: 18,
  sembilanbelas: 19,
  duapuluh: 20,
  tigapuluh: 30,
  empatpuluh: 40,
  limapuluh: 50,
  enampuluh: 60,
  tujuhpuluh: 70,
  delapanpuluh: 80,
  sembilanpuluh: 90,
  seratus: 100,
  seribu: 1000,
  sejuta: 1000000,
};

const SCALE_WORDS: Record<string, number> = {
  ribu: 1000,
  juta: 1000000,
  miliar: 1000000000,
  milyar: 1000000000,
};

const SUB_SCALE_WORDS = new Set(['belas', 'puluh', 'ratus']);

function isNumberWordToken(token: string): boolean {
  return (
    token in EXACT_NUMBER_WORDS ||
    token in SCALE_WORDS ||
    SUB_SCALE_WORDS.has(token)
  );
}

/**
 * Mencoba mengurai potongan kata bilangan bahasa Indonesia (mis. ["dua", "puluh", "empat"])
 * menjadi angka bulat. Mengembalikan null jika susunan katanya tidak valid.
 */
export function parseIndonesianIntegerWords(tokens: string[]): number | null {
  if (tokens.length === 0) return null;

  // Kasus khusus angka 0 hanya valid sebagai token tunggal "nol"
  if (tokens.length === 1 && tokens[0] === 'nol') {
    return 0;
  }

  let total = 0;
  let current = 0;
  let hasValue = false;

  for (let i = 0; i < tokens.length; i += 1) {
    const word = tokens[i];

    if (word === 'nol') {
      return null;
    }

    if (word in EXACT_NUMBER_WORDS) {
      const val = EXACT_NUMBER_WORDS[word];
      if (val >= 1000) {
        if (current > 0) return null;
        total += val;
        current = 0;
        hasValue = true;
      } else if (val === 100) {
        if (current >= 100) return null;
        current += 100;
        hasValue = true;
      } else if (val >= 20 && val % 10 === 0) {
        if (current % 100 !== 0) return null;
        current += val;
        hasValue = true;
      } else if (val >= 10 && val <= 19) {
        if (current % 100 !== 0) return null;
        current += val;
        hasValue = true;
      } else {
        // 1..9
        if (current % 10 !== 0) return null;
        current += val;
        hasValue = true;
      }
      continue;
    }

    if (word === 'belas') {
      // Hanya valid setelah angka 2..9 (mis. "dua belas")
      const lastDigit = current % 10;
      if (lastDigit < 2 || lastDigit > 9 || current % 100 !== lastDigit) {
        return null;
      }
      current = current - lastDigit + (10 + lastDigit);
      hasValue = true;
      continue;
    }

    if (word === 'puluh') {
      const lastDigit = current % 10;
      if (lastDigit < 2 || lastDigit > 9 || current % 100 !== lastDigit) {
        return null;
      }
      current = current - lastDigit + lastDigit * 10;
      hasValue = true;
      continue;
    }

    if (word === 'ratus') {
      const lastDigit = current % 10;
      if (lastDigit < 2 || lastDigit > 9 || current !== lastDigit) {
        return null;
      }
      current = lastDigit * 100;
      hasValue = true;
      continue;
    }

    if (word in SCALE_WORDS) {
      const scale = SCALE_WORDS[word];
      if (!hasValue || current === 0) return null;
      total += current * scale;
      current = 0;
      continue;
    }

    return null;
  }

  if (!hasValue) return null;
  return total + current;
}

function consumeNumberPhrase(
  tokens: string[],
  startIdx: number
): { valueText: string; nextIdx: number } | null {
  let idx = startIdx;
  let negative = false;

  if (
    (tokens[idx] === 'minus' || tokens[idx] === 'negatif' || tokens[idx] === 'min') &&
    idx + 1 < tokens.length &&
    (isNumberWordToken(tokens[idx + 1]) || /^\d+([.,]\d+)?$/.test(tokens[idx + 1]))
  ) {
    negative = true;
    idx += 1;
  }

  let integerText: string | null = null;

  if (/^\d+([.,]\d+)?$/.test(tokens[idx])) {
    integerText = tokens[idx].replace(',', '.');
    idx += 1;
  } else if (isNumberWordToken(tokens[idx])) {
    let bestEnd = -1;
    let bestVal: number | null = null;

    let probe = idx;
    while (probe < tokens.length && isNumberWordToken(tokens[probe])) {
      const parsed = parseIndonesianIntegerWords(tokens.slice(idx, probe + 1));
      if (parsed !== null) {
        bestEnd = probe + 1;
        bestVal = parsed;
      }
      probe += 1;
    }

    if (bestVal === null || bestEnd === -1) return null;
    integerText = String(bestVal);
    idx = bestEnd;
  } else {
    return null;
  }

  // Dukungan desimal kata "koma" (mis. "tiga koma lima" -> "3.5")
  if (
    !integerText.includes('.') &&
    idx + 1 < tokens.length &&
    tokens[idx] === 'koma'
  ) {
    const afterIdx = idx + 1;
    if (/^\d+$/.test(tokens[afterIdx])) {
      integerText = `${integerText}.${tokens[afterIdx]}`;
      idx = afterIdx + 1;
    } else if (isNumberWordToken(tokens[afterIdx])) {
      let probe = afterIdx;
      let bestEnd = -1;
      let bestVal: number | null = null;

      while (probe < tokens.length && isNumberWordToken(tokens[probe])) {
        const parsed = parseIndonesianIntegerWords(
          tokens.slice(afterIdx, probe + 1)
        );
        if (parsed !== null) {
          bestEnd = probe + 1;
          bestVal = parsed;
        }
        probe += 1;
      }

      if (bestVal !== null && bestEnd !== -1) {
        integerText = `${integerText}.${bestVal}`;
        idx = bestEnd;
      }
    }
  }

  return {
    valueText: `${negative ? '-' : ''}${integerText}`,
    nextIdx: idx,
  };
}

/**
 * Menormalkan teks jawaban (menghapus pembungkus LaTeX sederhana, tanda baca akhir,
 * koma desimal, serta mengubah kata bilangan bahasa Indonesia menjadi angka).
 */
export function canonicalizeMathAnswer(raw: string): string {
  let text = raw.trim().toLowerCase();
  if (!text) return '';

  // Rapikan pembungkus LaTeX umum seperti $8$, $$24$$, \text{ cm}^3
  text = text
    .replace(/\$\$/g, ' ')
    .replace(/\$/g, ' ')
    .replace(/\\text\s*\{([^}]*)\}/g, '$1')
    .replace(/\\mathrm\s*\{([^}]*)\}/g, '$1')
    .replace(/\\times/g, 'x')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');

  // Samakan koma desimal yang diapit angka menjadi titik (mis. 3,5 -> 3.5)
  text = text.replace(/(\d),(\d)/g, '$1.$2');

  // Ubah tanda hubung antar kata menjadi spasi (mis. dua-puluh-empat -> dua puluh empat)
  text = text.replace(/([a-z])-([a-z])/g, '$1 $2');

  // Hapus tanda baca akhir kalimat yang tidak bermakna numerik
  text = text.replace(/[\s.,;:!?]+$/g, '').replace(/\s+/g, ' ').trim();
  if (!text) return '';

  // Pisahkan koma/titik koma daftar agar kata bilangan tetap terkonversi (mis. "enam, delapan")
  const tokens = text
    .replace(/([,;:])(?=\s|$)/g, ' $1 ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const matched = consumeNumberPhrase(tokens, i);
    if (matched) {
      out.push(matched.valueText);
      i = matched.nextIdx;
    } else {
      out.push(tokens[i]);
      i += 1;
    }
  }

  return out
    .join(' ')
    .replace(/\s+([,;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Memeriksa kecocokan jawaban siswa terhadap kunci jawaban:
 * - Teks sama persis (case-insensitive & rapi spasi)
 * - Ekuivalensi angka <-> kata bilangan bahasa Indonesia (mis. "8" === "delapan",
 *   "12" === "dua belas", "6 sisi" === "enam sisi")
 * - Ekuivalensi nilai numerik murni (mis. "08" === "8", "3,5" === "3.5")
 */
export function isMathAnswerMatch(
  userInput: string,
  expectedAnswer: string
): boolean {
  const rawUser = userInput.trim().toLowerCase();
  const rawExpected = expectedAnswer.trim().toLowerCase();
  if (!rawUser || !rawExpected) return false;

  if (rawUser === rawExpected) return true;

  const canonUser = canonicalizeMathAnswer(userInput);
  const canonExpected = canonicalizeMathAnswer(expectedAnswer);
  if (!canonUser || !canonExpected) return false;

  if (canonUser === canonExpected) return true;

  // Cek kecocokan nilai numerik murni (mis. "08" vs "8" atau "3.50" vs "3.5")
  const numPattern = /^-?\d+(\.\d+)?$/;
  if (numPattern.test(canonUser) && numPattern.test(canonExpected)) {
    const a = Number(canonUser);
    const b = Number(canonExpected);
    if (Number.isFinite(a) && Number.isFinite(b) && a === b) {
      return true;
    }
  }

  return false;
}
