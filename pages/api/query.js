/**
 * Query API endpoint
 * Performs vector similarity search and RAG generation
 * 
 * TODO: For production, replace with MongoDB Atlas Vector Search
 * https://www.mongodb.com/docs/atlas/atlas-vector-search/vector-search-stage/
 */
import { connectToDatabase } from '../../lib/mongo';
import DocumentChunk from '../../models/DocumentChunk';
import { getEmbedding, getChatCompletion } from '../../lib/openai';

/**
 * Compute cosine similarity between two vectors
 */
function cosineSimilarity(a, b) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { query, chatHistory = [], topK = 5 } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  try {
    await connectToDatabase();

    // Step 1: Get query embedding
    const queryEmbedding = await getEmbedding(query);

    // Step 2: Fetch candidate chunks (recent N chunks)
    // TODO: For production, use MongoDB Atlas Vector Search
    // This simple approach fetches all chunks and computes similarity in JS
    const candidateChunks = await DocumentChunk.find({})
      .sort({ uploadedAt: -1 })
      .limit(100) // Limit candidates for performance
      .lean();

    if (candidateChunks.length === 0) {
      return res.status(200).json({
        answer: "No documents have been uploaded yet. Please upload a document first.",
        sources: [],
      });
    }

    // Step 3: Compute similarity and get top-k
    const scored = candidateChunks.map((chunk) => ({
      ...chunk,
      similarity: cosineSimilarity(queryEmbedding, chunk.embedding),
    }));

    scored.sort((a, b) => b.similarity - a.similarity);
    const topChunks = scored.slice(0, topK);

    // Step 4: Build context from top chunks
    const context = topChunks
      .map((c, i) => `[Source: ${c.filename}]\n${c.text}`)
      .join('\n\n---\n\n');

    // Step 5: Generate answer using RAG
    const answer = await getChatCompletion(query, context, chatHistory);

    res.status(200).json({
      answer,
      sources: topChunks.map((c) => ({
        filename: c.filename,
        chunkId: c.chunkId,
        similarity: c.similarity.toFixed(4),
        preview: c.text.slice(0, 100) + '...',
      })),
    });
  } catch (err) {
    console.error('Query error:', err);
    res.status(500).json({ error: 'Query failed: ' + err.message });
  }
}
