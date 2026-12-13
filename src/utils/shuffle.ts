import { QuizQuestion } from '../data/quizQuestions';

function getRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;

  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const maxUint32 = 0xffffffff;
    const limit = maxUint32 - (maxUint32 % maxExclusive);
    const buf = new Uint32Array(1);
    let value = 0;
    do {
      globalThis.crypto.getRandomValues(buf);
      value = buf[0];
    } while (value >= limit);
    return value % maxExclusive;
  }

  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Performs a back-and-forth (reverse + forward) unbiased Fisher-Yates shuffle
 * so items from the start, middle, and end are thoroughly scrambled every run.
 */
export function shuffleBidirectional<T>(items: readonly T[]): T[] {
  const copy = [...items];
  const n = copy.length;
  if (n <= 1) return copy;

  // Backward pass (end -> start)
  for (let i = n - 1; i > 0; i--) {
    const j = getRandomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  // Forward pass (start -> end)
  for (let i = 0; i < n - 1; i++) {
    const j = i + getRandomInt(n - i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  // Guarantee the first item changes on consecutive launches when possible
  if (copy[0] === items[0]) {
    const swapIdx = 1 + getRandomInt(n - 1);
    [copy[0], copy[swapIdx]] = [copy[swapIdx], copy[0]];
  }

  return copy;
}

const PINNED_OPTION_PATTERN =
  /^(all|none)\s+of\s+(the\s+)?(above|these|following)\b/i;

/**
 * Randomizes the A/B/C/D options of a question while keeping `correctIndex`
 * accurately mapped to the moved correct choice.
 */
export function shuffleQuestionOptions(question: QuizQuestion): QuizQuestion {
  const options = question.options;
  if (!Array.isArray(options) || options.length !== 4) {
    return { ...question };
  }

  const pinnedIdx = options.findIndex((opt) =>
    PINNED_OPTION_PATTERN.test(opt.trim())
  );

  let order: number[];
  if (pinnedIdx !== -1) {
    const movable = shuffleBidirectional(
      [0, 1, 2, 3].filter((i) => i !== pinnedIdx)
    );
    order = [...movable, pinnedIdx];
  } else {
    order = shuffleBidirectional([0, 1, 2, 3]);
  }

  const shuffledOptions = [
    options[order[0]],
    options[order[1]],
    options[order[2]],
    options[order[3]],
  ] as [string, string, string, string];

  const mappedCorrect = order.indexOf(question.correctIndex);
  const newCorrectIndex = (
    mappedCorrect === 0 ||
    mappedCorrect === 1 ||
    mappedCorrect === 2 ||
    mappedCorrect === 3
      ? mappedCorrect
      : 0
  ) as 0 | 1 | 2 | 3;

  return {
    ...question,
    options: shuffledOptions,
    correctIndex: newCorrectIndex,
  };
}

/**
 * Shuffles both the question sequence (back-and-forth) and every question's
 * A-D option positions so students cannot memorize fixed patterns.
 */
export function prepareShuffledDeck(
  questions: readonly QuizQuestion[]
): QuizQuestion[] {
  return shuffleBidirectional(questions).map((q) => shuffleQuestionOptions(q));
}
