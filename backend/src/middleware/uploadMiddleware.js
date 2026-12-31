const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const RECORDS_UPLOAD_DIR = path.resolve(__dirname, "../../uploads/records");

if (!fs.existsSync(RECORDS_UPLOAD_DIR)) {
  fs.mkdirSync(RECORDS_UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, RECORDS_UPLOAD_DIR);
  },
  filename(_req, file, cb) {
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || ".bin";
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES[file.mimetype]) {
    const err = new Error(
      "Unsupported file type. Allowed formats: PDF, JPG, PNG, and WebP."
    );
    err.statusCode = 400;
    return cb(err, false);
  }
  return cb(null, true);
}

const uploadRecordFile = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

module.exports = {
  RECORDS_UPLOAD_DIR,
  uploadRecordFile,
};
