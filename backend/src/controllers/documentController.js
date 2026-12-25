const path = require('path');
const fs = require('fs');
const Document = require('../models/Document');
const UserActivity = require('../models/UserActivity');
const storageService = require('../services/storageService');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const getDocuments = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { category } = req.query;

    const filter = { userId };
    if (category && category !== 'all') {
      filter.category = category;
    }

    const docs = await Document.find(filter)
      .populate('jobId', 'company title')
      .sort({ createdAt: -1 });

    return successResponse(res, 200, 'Documents retrieved', docs);
  } catch (error) {
    next(error);
  }
};

const uploadDocument = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { title, category, jobId } = req.body;

    if (!req.file) {
      return errorResponse(res, 400, 'File upload is required');
    }

    const saved = await storageService.saveFile(req.file, 'documents');

    const doc = await Document.create({
      userId,
      jobId: jobId || null,
      title: title || req.file.originalname,
      category: category || 'Other',
      filePath: saved.url,
      fileSize: req.file.size,
      mimeType: req.file.mimetype
    });

    await UserActivity.create({
      userId,
      action: 'DOCUMENT_UPLOADED',
      description: `Uploaded document: ${doc.title} (${doc.category})`,
      metadata: { docId: doc._id }
    });

    return successResponse(res, 201, 'Document uploaded successfully', doc);
  } catch (error) {
    next(error);
  }
};

const downloadDocument = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const doc = await Document.findOne({ _id: req.params.id, userId });

    if (!doc) return errorResponse(res, 404, 'Document not found or access denied');

    // Local file path resolution
    const localPath = path.join(__dirname, '../../', doc.filePath.replace(/^\//, ''));
    if (fs.existsSync(localPath)) {
      const ext = path.extname(localPath);
      const baseTitle = (doc.title || 'document').replace(/[\r\n"]/g, '_').trim();
      const downloadName = path.extname(baseTitle) ? baseTitle : `${baseTitle}${ext}`;
      const mimeType = doc.mimeType || 'application/octet-stream';
      const isInline = req.query.inline === '1' || req.query.inline === 'true';

      res.setHeader('Content-Type', mimeType);
      res.setHeader(
        'Content-Disposition',
        `${isInline ? 'inline' : 'attachment'}; filename="${downloadName}"`
      );
      res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
      return fs.createReadStream(localPath).pipe(res);
    }

    if (/^https?:\/\//i.test(doc.filePath)) {
      return res.redirect(doc.filePath);
    }
    return errorResponse(res, 404, 'Document file is missing from server storage');
  } catch (error) {
    next(error);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const doc = await Document.findOneAndDelete({ _id: req.params.id, userId });

    if (!doc) return errorResponse(res, 404, 'Document not found');

    const localPath = path.join(__dirname, '../../', doc.filePath.replace(/^\//, ''));
    await storageService.deleteFile(localPath);

    return successResponse(res, 200, 'Document deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDocuments,
  uploadDocument,
  downloadDocument,
  deleteDocument
};
