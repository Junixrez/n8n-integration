/**
 * OpenAI API wrapper for embeddings and chat completions
 * Uses official openai npm client
 * 
 * Docs: https://platform.openai.com/docs/api-reference
 */
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
const CHAT_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

/**
 * Generate embedding vector for text
 * @param {string} text - Text to embed
 * @returns {Promise<number[]>} - Embedding vector
 */
export async function getEmbedding(text) {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });
  return response.data[0].embedding;
}

/**
 * Generate chat completion with RAG context
 * @param {string} query - User question
 * @param {string} context - Retrieved context from chunks
 * @param {Array} chatHistory - Previous messages
 * @returns {Promise<string>} - Assistant response
 */
export async function getChatCompletion(query, context, chatHistory = []) {
  const systemPrompt = `You are a helpful assistant that answers questions based on the provided context.
If the answer is not found in the context, say "I don't know based on the provided documents."
Always cite which source document the information came from when possible.

CONTEXT:
${context}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...chatHistory,
    { role: 'user', content: query },
  ];

  const response = await openai.chat.completions.create({
    model: CHAT_MODEL,
    messages,
    temperature: 0.7,
    max_tokens: 1000,
  });

  return response.choices[0].message.content;
}
