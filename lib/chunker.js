/**
 * Text chunking strategies for RAG
 * Each function returns array of { id, text, start, end }
 */

/**
 * Fixed-size chunking with overlap
 * @param {string} text - Full text to chunk
 * @param {number} sizeChars - Chunk size in characters
 * @param {number} overlap - Overlap between chunks
 * @returns {Array<{id: number, text: string, start: number, end: number}>}
 */
export function chunkFixed(text, sizeChars = 1000, overlap = 200) {
  const chunks = [];
  let start = 0;
  let id = 0;

  while (start < text.length) {
    const end = Math.min(start + sizeChars, text.length);
    chunks.push({
      id: id++,
      text: text.slice(start, end),
      start,
      end,
    });
    start += sizeChars - overlap;
    if (start >= text.length) break;
  }

  return chunks;
}

/**
 * Sentence-based chunking
 * Splits by sentences, groups until maxChars reached
 * @param {string} text - Full text to chunk
 * @param {number} maxChars - Max characters per chunk
 * @returns {Array<{id: number, text: string, start: number, end: number}>}
 */
export function chunkBySentence(text, maxChars = 1000) {
  // Simple sentence splitter (handles . ! ? followed by space/newline)
  const sentenceRegex = /[^.!?]*[.!?]+[\s\n]*/g;
  const sentences = text.match(sentenceRegex) || [text];
  
  const chunks = [];
  let currentChunk = '';
  let currentStart = 0;
  let id = 0;
  let charIndex = 0;

  for (const sentence of sentences) {
    if (currentChunk.length + sentence.length > maxChars && currentChunk.length > 0) {
      chunks.push({
        id: id++,
        text: currentChunk.trim(),
        start: currentStart,
        end: charIndex,
      });
      currentChunk = sentence;
      currentStart = charIndex;
    } else {
      currentChunk += sentence;
    }
    charIndex += sentence.length;
  }

  // Add remaining text
  if (currentChunk.trim()) {
    chunks.push({
      id: id++,
      text: currentChunk.trim(),
      start: currentStart,
      end: text.length,
    });
  }

  return chunks;
}

/**
 * Semantic-approximate chunking
 * Splits by paragraphs, merges to target size
 * @param {string} text - Full text to chunk
 * @param {number} targetChars - Target characters per chunk
 * @returns {Array<{id: number, text: string, start: number, end: number}>}
 */
export function chunkSemanticApprox(text, targetChars = 1200) {
  // Split by double newlines (paragraphs)
  const paragraphs = text.split(/\n\n+/);
  
  const chunks = [];
  let currentChunk = '';
  let currentStart = 0;
  let id = 0;
  let charIndex = 0;

  for (const para of paragraphs) {
    const paraWithBreak = para + '\n\n';
    
    if (currentChunk.length + paraWithBreak.length > targetChars * 1.2 && currentChunk.length > 0) {
      chunks.push({
        id: id++,
        text: currentChunk.trim(),
        start: currentStart,
        end: charIndex,
      });
      currentChunk = paraWithBreak;
      currentStart = charIndex;
    } else {
      currentChunk += paraWithBreak;
    }
    charIndex += paraWithBreak.length;
  }

  // Add remaining
  if (currentChunk.trim()) {
    chunks.push({
      id: id++,
      text: currentChunk.trim(),
      start: currentStart,
      end: text.length,
    });
  }

  return chunks;
}

/**
 * Get chunker function by strategy name
 * @param {string} strategy - 'fixed' | 'sentence' | 'semantic'
 * @returns {Function}
 */
export function getChunker(strategy = 'fixed') {
  const strategies = {
    fixed: chunkFixed,
    sentence: chunkBySentence,
    semantic: chunkSemanticApprox,
  };
  return strategies[strategy] || strategies.fixed;
}
