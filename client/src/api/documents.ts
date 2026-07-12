import { apiFetch, getToken } from './auth.js';

export interface VehicleDocument {
  id: string;
  vehicleId: string;
  docType: string;
  fileName: string;
  expiryDate?: string;
  uploadedAt: string;
}

export async function getDocuments(vehicleId?: string): Promise<VehicleDocument[]> {
  const query = vehicleId ? `?vehicleId=${vehicleId}` : '';
  return apiFetch(`/documents${query}`);
}

export async function uploadDocument(data: {
  vehicleId: string;
  docType: string;
  fileName: string;
  fileData: string; // base64 string
  expiryDate?: string;
}): Promise<VehicleDocument> {
  return apiFetch('/documents', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteDocument(id: string): Promise<{ message: string }> {
  return apiFetch(`/documents/${id}`, {
    method: 'DELETE',
  });
}

export function getDocumentDownloadUrl(id: string): string {
  const token = getToken();
  return `http://localhost:4000/documents/${id}/file?token=${token || ''}`;
}
