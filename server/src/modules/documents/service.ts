import fs from 'fs';
import path from 'path';

interface DocumentMetadata {
  id: string;
  vehicleId: string;
  docType: string;
  fileName: string;
  expiryDate?: string;
  uploadedAt: string;
  mimeType: string;
}

const metadataFile = path.resolve(process.cwd(), 'src/lib/documents.json');
const uploadsDir = path.resolve(process.cwd(), 'uploads');

// Ensure directories exist
if (!fs.existsSync(path.dirname(metadataFile))) {
  fs.mkdirSync(path.dirname(metadataFile), { recursive: true });
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

export class DocumentsService {
  private static loadMetadata(): DocumentMetadata[] {
    if (!fs.existsSync(metadataFile)) {
      return [];
    }
    try {
      return JSON.parse(fs.readFileSync(metadataFile, 'utf8'));
    } catch {
      return [];
    }
  }

  private static saveMetadata(data: DocumentMetadata[]) {
    fs.writeFileSync(metadataFile, JSON.stringify(data, null, 2), 'utf8');
  }

  static async list(vehicleId?: string): Promise<DocumentMetadata[]> {
    const list = this.loadMetadata();
    if (vehicleId) {
      return list.filter((doc) => doc.vehicleId === vehicleId);
    }
    return list;
  }

  static async upload(data: {
    vehicleId: string;
    docType: string;
    fileName: string;
    fileData: string; // base64 string
    expiryDate?: string;
  }): Promise<DocumentMetadata> {
    const id = Math.random().toString(36).substring(2, 9);
    
    // Parse base64
    const matches = data.fileData.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    let buffer: Buffer;
    let mimeType = 'application/octet-stream';

    if (matches && matches.length === 3) {
      mimeType = matches[1];
      buffer = Buffer.from(matches[2], 'base64');
    } else {
      buffer = Buffer.from(data.fileData, 'base64');
    }

    const filePath = path.join(uploadsDir, `${id}_${data.fileName}`);
    fs.writeFileSync(filePath, buffer);

    const doc: DocumentMetadata = {
      id,
      vehicleId: data.vehicleId,
      docType: data.docType,
      fileName: data.fileName,
      expiryDate: data.expiryDate,
      uploadedAt: new Date().toISOString(),
      mimeType,
    };

    const metadata = this.loadMetadata();
    metadata.push(doc);
    this.saveMetadata(metadata);

    return doc;
  }

  static getFilePath(id: string): { filePath: string; fileName: string; mimeType: string } | null {
    const metadata = this.loadMetadata();
    const doc = metadata.find((d) => d.id === id);
    if (!doc) return null;

    const filePath = path.join(uploadsDir, `${id}_${doc.fileName}`);
    if (!fs.existsSync(filePath)) return null;

    return {
      filePath,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
    };
  }

  static async delete(id: string): Promise<boolean> {
    const metadata = this.loadMetadata();
    const index = metadata.findIndex((d) => d.id === id);
    if (index === -1) return false;

    const doc = metadata[index];
    const filePath = path.join(uploadsDir, `${id}_${doc.fileName}`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    metadata.splice(index, 1);
    this.saveMetadata(metadata);
    return true;
  }
}
