/**
 * File upload API endpoint
 * Accepts .txt, .md, .pdf files
 * Extracts text and returns it for ingestion
 *
 * Uses formidable for multipart parsing
 */
import formidable from "formidable";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

// Disable Next.js body parsing for file uploads
export const config = {
  api: {
    bodyParser: false,
  },
};

/**
 * Extract text from PDF using pdf-parse
 * TODO: For production, consider more robust PDF extraction
 */
async function extractPdfText(filePath) {
  const pdfParse = (await import("pdf-parse")).default;
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return data.text;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const form = formidable({
    maxFileSize: 10 * 1024 * 1024, // 10MB limit
  });

  try {
    const [fields, files] = await form.parse(req);
    const file = files.file?.[0];

    if (!file) {
      return res.status(400).json({ error: "No file provided" });
    }

    const ext = path.extname(file.originalFilename || "").toLowerCase();
    let text = "";

    // Extract text based on file type
    if (ext === ".txt" || ext === ".md") {
      text = fs.readFileSync(file.filepath, "utf-8");
    } else if (ext === ".pdf") {
      text = await extractPdfText(file.filepath);
    } else {
      return res
        .status(400)
        .json({ error: "Unsupported file type. Use .txt, .md, or .pdf" });
    }

    // Convert file to base64
    const fileBuffer = fs.readFileSync(file.filepath);
    const base64File = fileBuffer.toString("base64");

    // Send to webhook
    try {
      const webhookResponse = await fetch(process.env.WEBHOOK_UPLOAD_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filename: file.originalFilename,
          fileSize: file.size,
          mimeType: file.mimetype,
          base64: base64File,
          uploadedAt: new Date().toISOString(),
        }),
      });

      if (!webhookResponse.ok) {
        console.error("Webhook error:", await webhookResponse.text());
      }
    } catch (webhookErr) {
      console.error("Failed to send to webhook:", webhookErr);
      // Continue processing even if webhook fails
    }

    // Clean up temp file
    fs.unlinkSync(file.filepath);

    const docId = randomUUID();

    res.status(200).json({
      docId,
      filename: file.originalFilename,
      text,
      lengthChars: text.length,
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: "Upload failed: " + err.message });
  }
}
