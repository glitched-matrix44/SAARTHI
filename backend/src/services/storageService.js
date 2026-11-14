const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

let cloudinary = null;
if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
  try {
    cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
    logger.info('[Storage] Cloudinary integration configured.');
  } catch (err) {
    logger.warn('[Storage] Cloudinary initialization skipped, falling back to local storage.');
  }
}

const storageService = {
  // Store uploaded file
  saveFile: async (file, folder = 'documents') => {
    // If Cloudinary is available and enabled
    if (cloudinary && process.env.STORAGE_PROVIDER === 'cloudinary') {
      try {
        const uploadResult = await cloudinary.uploader.upload(file.path, {
          folder: `applyiq/${folder}`,
          resource_type: 'auto'
        });
        // Remove temp local file
        fs.unlink(file.path, () => {});
        return {
          url: uploadResult.secure_url,
          publicId: uploadResult.public_id,
          size: uploadResult.bytes || file.size,
          mimeType: file.mimetype
        };
      } catch (err) {
        logger.warn(`Cloudinary upload failed: ${err.message}. Saving locally.`);
      }
    }

    // Local file path return
    const relativePath = path.relative(path.join(__dirname, '../../'), file.path);
    return {
      url: `/uploads/${folder}/${path.basename(file.path)}`,
      filePath: file.path,
      relativePath: relativePath.replace(/\\/g, '/'),
      size: file.size,
      mimeType: file.mimetype
    };
  },

  // Delete file
  deleteFile: async (filePath) => {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
      }
    } catch (err) {
      logger.error(`Error deleting file: ${err.message}`);
    }
    return false;
  }
};

module.exports = storageService;
