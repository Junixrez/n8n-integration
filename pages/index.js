/**
 * Main page - File upload and RAG chat interface
 */
import { useState } from 'react';
import FileUploader from '../components/FileUploader';
import Chat from '../components/Chat';

export default function Home() {
  const [documents, setDocuments] = useState([]);

  const handleUploadComplete = (doc) => {
    setDocuments((prev) => [...prev, doc]);
  };

  return (
    <div className="container">
      <h1>📄 AI Chat</h1>
      
      <FileUploader onUploadComplete={handleUploadComplete} />

      {documents.length > 0 && (
        <div className="file-info">
          <strong>Indexed Documents:</strong>
          <ul>
            {documents.map((doc, i) => (
              <li key={i}>
                {doc.filename} ({doc.chunksCount} chunks)
              </li>
            ))}
          </ul>
        </div>
      )}

      <h2>Chat with your Documents</h2>
      <Chat documents={documents} />
    </div>
  );
}
