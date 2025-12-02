/**
 * Ingestion API endpoint
 * Chunks text, generates embeddings, stores in MongoDB
 */
import { connectToDatabase } from '../../lib/mongo';
import DocumentChunk from '../../models/DocumentChunk';
import { getEmbedding } from '../../lib/openai';
import { getChunker } from '../../lib/chunker';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { docId, filename, text, strategy = 'fixed' } = req.body;

  if (!docId || !filename || !text) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    await connectToDatabase();

    // Get chunker based on strategy
    const chunker = getChunker(strategy);
    const chunks = chunker(text);

    console.log(`Chunking ${filename} with '${strategy}' strategy: ${chunks.length} chunks`);

    // Process chunks and generate embeddings
    const documents = [];
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      
      // Generate deterministic chunkId for deduplication
      const chunkId = `${filename}-${i}`;

      // Get embedding from OpenAI
      const embedding = await getEmbedding(chunk.text);

      documents.push({
        docId,
        filename,
        chunkId,
        text: chunk.text,
        embedding,
        lengthChars: chunk.text.length,
        uploadedAt: new Date(),
      });

      // Log progress every 10 chunks
      if ((i + 1) % 10 === 0) {
        console.log(`Processed ${i + 1}/${chunks.length} chunks`);
      }
    }

    // Upsert chunks (update if chunkId exists, insert otherwise)
    for (const doc of documents) {
      await DocumentChunk.findOneAndUpdate(
        { chunkId: doc.chunkId },
        doc,
        { upsert: true, new: true }
      );
    }

    res.status(200).json({
      success: true,
      chunksCount: documents.length,
      strategy,
    });
  } catch (err) {
    console.error('Ingest error:', err);
    res.status(500).json({ error: 'Ingestion failed: ' + err.message });
  }
}
