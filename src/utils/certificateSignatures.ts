export const CEO_SIGNATORY = {
  name: 'Syed Sufiyan Ali',
  role: 'Institute CEO',
  org: 'Quizera Institute',
  // ViewBox 0 0 240 72 — expressive fountain-pen cursive signature paths
  paths: [
    // Sweeping capital S & 'Syed' flow
    'M 18 46 C 8 28, 34 10, 44 20 C 52 28, 22 44, 24 54 C 26 60, 42 52, 48 42 C 52 36, 56 46, 62 44 C 68 42, 72 34, 76 42 C 80 48, 86 36, 92 42',
    // Tall 'Sufiyan' loop + flowing ascender
    'M 96 42 C 92 22, 114 10, 118 22 C 122 32, 98 48, 108 52 C 116 54, 124 38, 130 44 C 136 48, 140 24, 146 18 C 150 14, 144 48, 152 46 C 158 44, 162 36, 168 44 C 172 48, 178 36, 184 44',
    // Crisp 'Ali' tail & signature underline flourish
    'M 188 46 C 194 26, 202 16, 206 32 C 208 42, 200 48, 214 40 C 220 36, 224 44, 228 38',
    'M 34 58 C 96 52, 162 50, 224 54',
  ],
};

export const CODEV_SIGNATORY = {
  name: 'Atif Soomro',
  role: 'Co-Developer',
  org: 'Quizera Engineering',
  // ViewBox 0 0 240 72 — distinct executive cursive signature paths
  paths: [
    // Sweeping capital A & 'Atif' crossbar
    'M 22 52 C 32 28, 46 10, 52 16 C 58 22, 54 44, 62 48 C 68 50, 74 34, 80 20 C 82 14, 78 48, 88 46 C 94 44, 100 34, 106 44',
    'M 28 38 C 46 34, 66 32, 92 30',
    // Rhythmic 'Soomro' loops & baseline stroke
    'M 114 46 C 106 26, 132 12, 138 22 C 144 32, 116 48, 126 52 C 136 54, 144 38, 152 42 C 158 46, 164 38, 170 42 C 176 46, 182 36, 188 42 C 194 48, 200 36, 208 42 C 214 46, 220 38, 226 42',
    'M 118 58 C 154 54, 192 52, 224 55',
  ],
};

function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function computeCredentialProof(params: {
  certificateId: string;
  rollNo: string;
  studentName: string;
  score: number;
  accuracy: number;
}): { digest: string; matrix: boolean[][] } {
  const seedText = `${params.certificateId}|${params.rollNo}|${params.studentName}|${params.score}|${params.accuracy}`;
  const h1 = fnv1aHash(seedText);
  const h2 = fnv1aHash(`${seedText}#TRD`);
  const hex1 = h1.toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  const hex2 = h2.toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  const digest = `${hex1}-${hex2}`;

  // Build 9x9 verification matrix with deterministic finder corners + data bits
  const size = 9;
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const setFinder = (ox: number, oy: number) => {
    for (let dy = 0; dy < 3; dy += 1) {
      for (let dx = 0; dx < 3; dx += 1) {
        const isBorder = dx === 0 || dy === 0 || dx === 2 || dy === 2;
        const isCenter = dx === 1 && dy === 1;
        matrix[oy + dy][ox + dx] = isBorder || isCenter;
      }
    }
  };

  setFinder(0, 0);
  setFinder(6, 0);
  setFinder(0, 6);

  let state = h1 ^ h2;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= 6;
      const inBottomLeft = r >= 6 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      matrix[r][c] = (state & 1) === 1;
    }
  }

  return { digest, matrix };
}
