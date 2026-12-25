import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import { useNotification } from '../../context/NotificationContext';
import {
  FolderLock,
  Upload,
  FileText,
  Download,
  Trash2,
  Eye,
  Plus
} from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const CATEGORIES = [
  'All',
  'Resume',
  'Cover Letter',
  'Offer Letter',
  'Job Description',
  'Certificate',
  'Transcript',
  'Other'
];

const DocumentsPage = () => {
  const [documents, setDocuments] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Offer Letter');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const { showToast } = useNotification();

  const fetchDocuments = async () => {
    try {
      const res = await api.get('/documents', {
        params: { category: activeCategory !== 'All' ? activeCategory : undefined }
      });
      setDocuments(res.data.data || []);
    } catch (err) {
      showToast('Error loading documents', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [activeCategory]);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast('Please select a file to upload', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('document', selectedFile);
    formData.append('title', uploadTitle || selectedFile.name);
    formData.append('category', uploadCategory);

    setIsUploading(true);
    try {
      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      showToast('Document uploaded successfully', 'success');
      setIsModalOpen(false);
      setUploadTitle('');
      setSelectedFile(null);
      fetchDocuments();
    } catch (err) {
      showToast('Failed to upload document', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this document permanently?')) return;
    try {
      await api.delete(`/documents/${id}`);
      setDocuments((prev) => prev.filter((d) => d._id !== id));
      showToast('Document deleted', 'success');
    } catch (err) {
      showToast('Error deleting document', 'error');
    }
  };

  const handleDownload = async (doc) => {
    setDownloadingId(doc._id);
    try {
      const res = await api.get(`/documents/${doc._id}/download`, {
        responseType: 'blob'
      });
      const contentType = res.headers?.['content-type'] || doc.mimeType || 'application/octet-stream';
      const disposition = res.headers?.['content-disposition'] || '';
      const nameMatch = disposition.match(/filename="?([^";\n]+)"?/i);
      const fallbackExt = doc.filePath?.match(/\.[a-zA-Z0-9]+$/)?.[0] || '';
      const rawName = nameMatch ? nameMatch[1] : (doc.title || 'document');
      const finalName = rawName.includes('.') ? rawName : `${rawName}${fallbackExt}`;

      const blob = new Blob([res.data], { type: contentType });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = finalName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      showToast(`Downloaded ${finalName}`, 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to download document', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePreview = async (doc) => {
    try {
      const res = await api.get(`/documents/${doc._id}/download?inline=1`, {
        responseType: 'blob'
      });
      const contentType = res.headers?.['content-type'] || doc.mimeType || 'application/pdf';
      const blob = new Blob([res.data], { type: contentType });
      const url = URL.createObjectURL(blob);
      setPreviewDoc({ title: doc.title, url, mimeType: contentType });
    } catch (err) {
      showToast('Failed to preview document', 'error');
    }
  };

  const closePreview = () => {
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  const canPreview = (doc) => {
    const mime = (doc.mimeType || '').toLowerCase();
    const path = (doc.filePath || '').toLowerCase();
    return mime.includes('pdf') || mime.startsWith('image/') || /\.(pdf|png|jpe?g|webp)$/i.test(path);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Documents
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Saved resumes, cover letters, and offer letters.
          </p>
        </div>

        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          Upload Document
        </Button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeCategory === cat
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Documents Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-44" count={6} />
        </div>
      ) : documents.length === 0 ? (
        <EmptyState
          icon={FolderLock}
          title="No documents uploaded in this category"
          description="Keep all your offer letters, cover letters, and transcripts in one encrypted vault."
          action={<Button onClick={() => setIsModalOpen(true)}>Upload Your First Asset</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => (
            <Card key={doc._id} hover className="flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <Badge variant="primary">{doc.category}</Badge>
                </div>

                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate mb-1">
                  {doc.title}
                </h4>
                <p className="text-[11px] text-slate-400 mb-3">
                  Uploaded {formatDate(doc.createdAt)}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={downloadingId === doc._id}
                    onClick={() => handleDownload(doc)}
                  >
                    <Download className="w-3.5 h-3.5 mr-1" />
                    Download
                  </Button>
                  {canPreview(doc) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handlePreview(doc)}
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      View
                    </Button>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(doc._id)}
                  className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Upload Document to Vault"
        size="md"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <Input
            label="Document Title"
            value={uploadTitle}
            onChange={(e) => setUploadTitle(e.target.value)}
            placeholder="e.g. Stripe Official Offer Letter"
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Category
            </label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select File (PDF, DOCX, TXT)
            </label>
            <input
              type="file"
              required
              onChange={(e) => setSelectedFile(e.target.files[0])}
              className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 dark:file:bg-primary-950/60 dark:file:text-primary-300 hover:file:bg-primary-100"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isUploading}>
              <Upload className="w-4 h-4 mr-1.5" />
              Upload Document
            </Button>
          </div>
        </form>
      </Modal>

      {/* Authenticated Preview Modal */}
      <Modal
        isOpen={Boolean(previewDoc)}
        onClose={closePreview}
        title={previewDoc?.title || 'Document Preview'}
        size="xl"
      >
        {previewDoc && (
          previewDoc.mimeType.startsWith('image/') ? (
            <img
              src={previewDoc.url}
              alt={previewDoc.title}
              className="max-h-[70vh] mx-auto rounded-xl object-contain"
            />
          ) : (
            <iframe
              src={previewDoc.url}
              title={previewDoc.title}
              className="w-full h-[70vh] rounded-xl border border-slate-200 dark:border-slate-700"
            />
          )
        )}
      </Modal>
    </div>
  );
};

export default DocumentsPage;
