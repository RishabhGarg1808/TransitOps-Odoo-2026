import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getDocuments, uploadDocument, deleteDocument, getDocumentDownloadUrl } from '../api/documents.js';
import { getVehicles } from '../api/vehicles.js';
import { getCurrentUser } from '../api/auth.js';
import { useToast } from '../components/Toast.js';

export default function DocumentsPage() {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();
  const currentUser = getCurrentUser();
  const isFleetManager = currentUser?.role === 'fleet_manager';

  // Filters state
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('');

  // Form / Modal state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  
  const [uploadData, setUploadData] = useState({
    vehicleId: '',
    docType: 'Insurance',
    expiryDate: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string>('');

  // Queries
  const { data: documents = [], isLoading: loadingDocs } = useQuery({
    queryKey: ['documents', vehicleFilter],
    queryFn: () => getDocuments(vehicleFilter || undefined),
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => getVehicles(),
  });

  // Mutations
  const uploadMutation = useMutation({
    mutationFn: uploadDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setIsDrawerOpen(false);
      setUploadData({ vehicleId: '', docType: 'Insurance', expiryDate: '' });
      setSelectedFile(null);
      setFileBase64('');
      setFormError(null);
      success('Document uploaded successfully');
    },
    onError: (err: any) => {
      setFormError(err.message || 'Failed to upload document');
      toastError(err.message || 'Failed to upload document');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      success('Document deleted successfully');
    },
    onError: (err: any) => {
      toastError(err.message || 'Failed to delete document');
    },
  });

  // File selection & base64 conversion
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setFormError('File size must be less than 5MB');
      return;
    }

    setSelectedFile(file);
    setFormError(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setFileBase64(reader.result);
      }
    };
    reader.onerror = () => {
      setFormError('Failed to read file');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!uploadData.vehicleId) {
      setFormError('Please select a vehicle');
      return;
    }
    if (!selectedFile || !fileBase64) {
      setFormError('Please select a file to upload');
      return;
    }

    uploadMutation.mutate({
      vehicleId: uploadData.vehicleId,
      docType: uploadData.docType,
      fileName: selectedFile.name,
      fileData: fileBase64,
      expiryDate: uploadData.expiryDate || undefined,
    });
  };

  const handleDelete = (id: string) => {
    const confirm = window.confirm('Are you sure you want to delete this document?');
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  // Helper date calculations for warning banners
  const today = new Date();
  const next30Days = new Date();
  next30Days.setDate(today.getDate() + 30);

  const expiredDocs = documents.filter((doc) => doc.expiryDate && new Date(doc.expiryDate) < today);
  const expiringSoonDocs = documents.filter((doc) => {
    if (!doc.expiryDate) return false;
    const exp = new Date(doc.expiryDate);
    return exp >= today && exp <= next30Days;
  });

  const filteredDocuments = documents.filter((doc) => {
    if (docTypeFilter && doc.docType !== docTypeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-8 px-4 sm:px-6 lg:px-8 text-slate-800 dark:text-slate-100">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">Vehicle Documents</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Store and track registration certificates, permits, PUC, and insurance renewals.</p>
        </div>
        {isFleetManager && (
          <button
            onClick={() => {
              setUploadData({ vehicleId: '', docType: 'Insurance', expiryDate: '' });
              setSelectedFile(null);
              setFileBase64('');
              setFormError(null);
              setIsDrawerOpen(true);
            }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-5 rounded-lg transition shadow-lg shadow-blue-500/20 text-sm cursor-pointer"
          >
            <span>+</span> Upload Document
          </button>
        )}
      </div>

      {/* Alert Banners */}
      {expiredDocs.length > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 rounded-2xl p-4 flex gap-3 text-rose-800 dark:text-rose-300">
          <svg className="w-6 h-6 shrink-0 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <h5 className="font-bold text-sm">Expired Documents Detected</h5>
            <p className="text-xs mt-0.5 opacity-90">
              There are {expiredDocs.length} expired vehicle documents. Please upload the renewed certificates immediately to maintain operation compliance.
            </p>
          </div>
        </div>
      )}

      {expiringSoonDocs.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-955/15 border border-amber-200 dark:border-amber-900/20 rounded-2xl p-4 flex gap-3 text-amber-800 dark:text-amber-300">
          <svg className="w-6 h-6 shrink-0 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <div>
            <h5 className="font-bold text-sm">Documents Expiring Soon</h5>
            <p className="text-xs mt-0.5 opacity-90">
              {expiringSoonDocs.length} vehicle documents are expiring within the next 30 days. Renewals should be scheduled soon.
            </p>
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
        <h3 className="text-xs font-bold text-gray-700 dark:text-slate-400 mb-3 uppercase tracking-wider">Document Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide mb-1">Select Vehicle</label>
            <select
              className="w-full border border-gray-200 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 rounded-lg p-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              value={vehicleFilter}
              onChange={(e) => setVehicleFilter(e.target.value)}
            >
              <option value="">All Vehicles</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registration_number} - {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide mb-1">Document Category</label>
            <select
              className="w-full border border-gray-200 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 rounded-lg p-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="Insurance">Insurance</option>
              <option value="Registration">Registration Certificate</option>
              <option value="PUC">PUC (Emission Certificate)</option>
              <option value="Permit">National Permit / Fitness</option>
              <option value="Service Record">Service Record / Receipts</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
      </div>

      {/* Documents Table */}
      <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        {loadingDocs ? (
          <div className="py-20 text-center text-slate-400 text-sm">Loading documents...</div>
        ) : filteredDocuments.length === 0 ? (
          <div className="py-20 text-center text-slate-500 text-sm">No vehicle documents logged.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-3">Vehicle Details</th>
                  <th className="py-4 px-3">Document Category</th>
                  <th className="py-4 px-3">File Reference</th>
                  <th className="py-4 px-3">Uploaded</th>
                  <th className="py-4 px-3">Expiry Date</th>
                  <th className="py-4 px-3">Status</th>
                  <th className="py-4 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60 text-sm text-slate-700 dark:text-slate-350">
                {filteredDocuments.map((doc) => {
                  const vehicleObj = vehicles.find((v) => v.id === doc.vehicleId);
                  const isExpired = doc.expiryDate ? new Date(doc.expiryDate) < today : false;
                  const isExpiringSoon = doc.expiryDate 
                    ? !isExpired && new Date(doc.expiryDate) <= next30Days
                    : false;

                  return (
                    <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-850/30 transition">
                      <td className="py-4 px-3 font-semibold text-slate-900 dark:text-white">
                        {vehicleObj ? (
                          <>
                            <div>{vehicleObj.name}</div>
                            <div className="text-xs text-slate-400 font-mono mt-0.5">{vehicleObj.registration_number}</div>
                          </>
                        ) : (
                          'Unknown Vehicle'
                        )}
                      </td>
                      <td className="py-4 px-3 font-bold text-slate-500 dark:text-slate-400">
                        {doc.docType}
                      </td>
                      <td className="py-4 px-3 font-mono text-xs max-w-xs truncate text-blue-600 dark:text-blue-400">
                        {doc.fileName}
                      </td>
                      <td className="py-4 px-3 text-slate-500">
                        {new Date(doc.uploadedAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-3">
                        {doc.expiryDate ? (
                          <span className={`font-semibold ${isExpired ? 'text-red-600 dark:text-red-400' : 'text-slate-700 dark:text-slate-300'}`}>
                            {new Date(doc.expiryDate).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-slate-400">No Expiry</span>
                        )}
                      </td>
                      <td className="py-4 px-3">
                        {doc.expiryDate ? (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            isExpired 
                              ? 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30'
                              : isExpiringSoon
                              ? 'bg-amber-50 dark:bg-amber-955/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30'
                              : 'bg-emerald-50 dark:bg-emerald-955/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30'
                          }`}>
                            {isExpired ? 'Expired' : isExpiringSoon ? 'Expiring Soon' : 'Valid'}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-4 px-3 text-right flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        <a
                          href={getDocumentDownloadUrl(doc.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-blue-600 dark:text-blue-400 font-bold py-1.5 px-3 rounded border border-gray-200 dark:border-slate-700 transition"
                        >
                          Download
                        </a>
                        {isFleetManager && (
                          <button
                            onClick={() => handleDelete(doc.id)}
                            className="text-xs bg-rose-50 hover:bg-rose-100 dark:bg-rose-955/20 dark:hover:bg-rose-900/30 text-rose-600 dark:text-rose-400 font-bold py-1.5 px-3 rounded border border-rose-200 dark:border-rose-900/30 transition cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload Document Drawer/Modal */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-gray-250 dark:border-slate-800 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto text-slate-800 dark:text-slate-100">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-gray-150 dark:border-slate-800">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Upload Vehicle Document</h3>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="text-slate-400 hover:text-slate-650 dark:hover:text-white transition text-lg font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {formError && (
                <div className="bg-rose-500/10 border border-rose-500/30 text-rose-450 p-3 rounded-lg text-xs text-center mt-4">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 mt-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Select Vehicle (Required)
                  </label>
                  <select
                    required
                    value={uploadData.vehicleId}
                    onChange={(e) => setUploadData({ ...uploadData, vehicleId: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="">Choose a vehicle...</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.registration_number} - {v.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Document Category
                  </label>
                  <select
                    value={uploadData.docType}
                    onChange={(e) => setUploadData({ ...uploadData, docType: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="Insurance">Insurance</option>
                    <option value="Registration">Registration Certificate</option>
                    <option value="PUC">PUC (Emission Certificate)</option>
                    <option value="Permit">National Permit / Fitness</option>
                    <option value="Service Record">Service Record / Receipts</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Document Expiry Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={uploadData.expiryDate}
                    onChange={(e) => setUploadData({ ...uploadData, expiryDate: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Upload File (PDF, PNG, JPG - Max 5MB)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={handleFileChange}
                    className="w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-950/20 dark:file:text-blue-400 hover:file:bg-blue-100 cursor-pointer"
                  />
                  {selectedFile && (
                    <p className="mt-1 text-xs text-slate-500 font-mono">
                      Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                    </p>
                  )}
                </div>
              </form>
            </div>

            <div className="pt-6 border-t border-gray-150 dark:border-slate-800 flex gap-4 mt-6">
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="flex-1 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-4 rounded-lg transition text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={uploadMutation.isPending}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-lg transition disabled:opacity-50 text-sm cursor-pointer"
              >
                {uploadMutation.isPending ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
