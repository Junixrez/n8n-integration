/**
 * Mongoose model for storing document chunks with embeddings
 * Embeddings stored as array of Numbers for vector similarity search
 * 
 * TODO: For production, consider using MongoDB Atlas Vector Search
 * https://www.mongodb.com/docs/atlas/atlas-vector-search/
 */
import mongoose from 'mongoose';

const DocumentChunkSchema = new mongoose.Schema({
  docId: { type: String, required: true, index: true },
  filename: { type: String, required: true },
  chunkId: { type: String, required: true, unique: true },
  text: { type: String, required: true },
  embedding: { type: [Number], required: true }, // Float32 array
  lengthChars: { type: Number, required: true },
  uploadedAt: { type: Date, default: Date.now },
});

// Index for faster queries by document
DocumentChunkSchema.index({ docId: 1, chunkId: 1 });

export default mongoose.models.DocumentChunk || 
  mongoose.model('DocumentChunk', DocumentChunkSchema);
