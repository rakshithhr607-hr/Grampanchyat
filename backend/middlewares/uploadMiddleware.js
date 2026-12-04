
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';

const uploadDir = path.join(
  os.tmpdir(),
  'gram-panchayat-uploads',
  'complaints'
);

// Create temporary upload directory if it does not exist
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },

  filename: (_req, file, cb) => {
    const ext =
      path.extname(file.originalname || '').toLowerCase() || '.jpg';

    const uniqueSuffix = `${Date.now()}-${Math.round(
      Math.random() * 1e9
    )}`;

    cb(null, `complaint-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (
    ALLOWED_MIME_TYPES.has(file.mimetype) &&
    ALLOWED_EXTENSIONS.has(ext)
  ) {
    return cb(null, true);
  }

  return cb(
    new Error(
      'Invalid file type. Only JPEG, PNG, WEBP, and GIF images are allowed.'
    )
  );
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 6,
  },
});

export const handleComplaintImageUpload = (
  fieldName = 'images',
  maxCount = 6
) => {
  const middleware = upload.array(fieldName, maxCount);

  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();

      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            message: 'Each image must be 5 MB or smaller.',
          });
        }

        if (
          err.code === 'LIMIT_FILE_COUNT' ||
          err.code === 'LIMIT_UNEXPECTED_FILE'
        ) {
          return res.status(400).json({
            message: `You can upload up to ${maxCount} images at once.`,
          });
        }

        return res.status(400).json({ message: err.message });
      }

      return res.status(400).json({
        message: err.message || 'Invalid image upload.',
      });
    });
  };
};
