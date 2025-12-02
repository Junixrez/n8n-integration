/**
 * File upload component with chunking strategy selection
 * Handles file selection, upload, and ingestion
 */
import { useState } from 'react';

export default function FileUploader({ onUploadComplete }) {
  const [file, setFile] = useState(null);
  const [strategy, setStrategy] = useState('fixed');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setProgress('Uploading file...');
    setError('');

    try {
      // Step 1: Upload file
      const formData = new FormData();
      formData.append('file', file);

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) {
        throw new Error('Upload failed');
      }

      const { docId, filename, text } = await uploadRes.json();
      setProgress('Chunking and embedding...');

      // Step 2: Ingest (chunk + embed + store)
      const ingestRes = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docId, filename, text, strategy }),
      });

      if (!ingestRes.ok) {
        throw new Error('Ingestion failed');
      }

      const { chunksCount } = await ingestRes.json();
      setProgress(`Done! ${chunksCount} chunks created.`);
      
      onUploadComplete?.({ docId, filename, chunksCount });
      setFile(null);
    } catch (err) {
      setError(err.message);
      setProgress('');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="uploader">
      <h2>Upload Document</h2>
      
      <div className="strategy-select">
        <label>Chunking Strategy: </label>
        <select value={strategy} onChange={(e) => setStrategy(e.target.value)}>
          <option value="fixed">Fixed Size (1000 chars, 200 overlap)</option>
          <option value="sentence">Sentence-based</option>
          <option value="semantic">Semantic (paragraph-based)</option>
        </select>
      </div>

      <input
        type="file"
        id="file-input"
        accept=".txt,.md,.pdf"
        onChange={handleFileChange}
      />
      <label htmlFor="file-input">
        {file ? file.name : 'Choose a file (.txt, .md, .pdf)'}
      </label>

      <br />
      <button onClick={handleUpload} disabled={!file || uploading}>
        {uploading ? 'Processing...' : 'Upload & Index'}
      </button>

      {progress && <p className="progress">{progress}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
