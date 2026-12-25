const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { auth } = require('../middleware/auth');

const UPLOAD_DIR = path.join(__dirname, '../../uploads');
const KYC_DIR = path.join(UPLOAD_DIR, 'kyc');

fs.mkdirSync(KYC_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/\.(jpg|jpeg|png|webp)$/i.test(path.extname(file.originalname))) {
      return cb(new Error('Only jpg/png/webp allowed'));
    }
    cb(null, true);
  },
});

router.post('/', auth, upload.array('files', 4), (req, res) => {
  const urls = req.files.map((f) => `/uploads/${f.filename}`);
  res.status(201).json({ urls });
});

// KYC storage (separate destination from public uploads)
const kycStorage = multer.diskStorage({
  destination: KYC_DIR,
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const kycUpload = multer({
  storage: kycStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/\.(jpg|jpeg|png|webp|pdf)$/i.test(path.extname(file.originalname))) {
      return cb(new Error('Only jpg/jpeg/png/webp/pdf allowed'));
    }
    cb(null, true);
  },
}).fields([
  { name: 'nrcFrontImage', maxCount: 1 },
  { name: 'nrcBackImage', maxCount: 1 },
  { name: 'recommendationLetterImage', maxCount: 1 },
]);

// Protected KYC download: admin OR the submitting user only
router.get('/kyc/:filename', auth, async (req, res, next) => {
  try {
    const User = require('../models/User');
    const filename = req.params.filename;
    const filePath = path.join(KYC_DIR, filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found' } });
    }
    const user = req.user;
    let isOwner = false;
    if (user.orgInfo) {
      const urls = [
        user.orgInfo.nrcFrontImage,
        user.orgInfo.nrcBackImage,
        user.orgInfo.recommendationLetterImage,
      ];
      isOwner = urls.includes(`/uploads/kyc/${filename}`);
    }
    if (user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'KYC file access restricted' } });
    }
    res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
});

module.exports = { router, kycUpload };
