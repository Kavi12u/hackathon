const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { auth } = require('../middleware/auth');

const UPLOAD_DIR = path.join(__dirname, '../../uploads');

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

module.exports = router;
