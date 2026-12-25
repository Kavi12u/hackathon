const router = require('express').Router();
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { kycUpload } = require('./uploads');

const ORG_TYPES = ['NGO', 'CBO', 'Social/Rescue Group', 'Environmental Group', 'Other'];
const OPERATING_LEVELS = ['Township', 'District', 'State-Region', 'Union'];

// Myanmar NRC format: relaxed, accepts English & Myanmar scripts, optional spaces
const NRC_REGEX = /^(?:[1-9]|1[0-4]|[၁-၉]|၁[၀-၄])\s*\/\s*[A-Za-z\u1000-\u109F]+\s*\(\s*[A-Za-z\u1000-\u109F]+\s*\)\s*[0-9၀-၉]{6}$/i;

function normalizeNrc(s) {
  return String(s || '')
    .trim()
    .toUpperCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s*\(\s*/g, '(')
    .replace(/\s*\)\s*/g, ')');
}

const UPLOAD_DIR = path.join(__dirname, '../../uploads');
const KYC_DIR = path.join(UPLOAD_DIR, 'kyc');
fs.mkdirSync(KYC_DIR, { recursive: true });

// Apply for organization status (KYC-style, multipart/form-data)
router.patch('/me/apply-org', auth, kycUpload, async (req, res, next) => {
  try {
    const {
      organizationName,
      organizationType,
      operatingLevel,
      township,
      officialEmail,
      websiteOrSocialUrl,
      representativeName,
      phoneNumber,
      residentialAddress,
      nrcNumber,
      agreedToTerms,
    } = req.body;

    const errors = [];

    if (!organizationName || !organizationName.trim()) errors.push('Organization Name is required');
    if (!organizationType || !ORG_TYPES.includes(organizationType)) errors.push('Invalid Organization Type');
    if (!operatingLevel || !OPERATING_LEVELS.includes(operatingLevel)) errors.push('Invalid Operating Level');
    if (!township || !township.trim()) errors.push('Township is required');
    if (!officialEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(officialEmail.trim())) errors.push('Official Email is invalid');
    if (!representativeName || !representativeName.trim()) errors.push('Representative Name is required');
    if (!phoneNumber || !phoneNumber.trim()) errors.push('Phone Number is required');
    if (!residentialAddress || !residentialAddress.trim()) errors.push('Residential Address is required');
    if (!nrcNumber || !NRC_REGEX.test(nrcNumber.trim())) errors.push('NRC Number format is invalid (e.g. 12/YaKaNa(N)123456)');
    if (agreedToTerms !== 'true' && agreedToTerms !== true) errors.push('You must agree to the terms');
    if (errors.length > 0) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: errors } });
    }

    const files = req.files || {};
    const nrcFrontFile = files.nrcFrontImage?.[0];
    const nrcBackFile = files.nrcBackImage?.[0];
    const recFile = files.recommendationLetterImage?.[0];
    if (!nrcFrontFile || !nrcBackFile || !recFile) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'NRC Front, NRC Back, and Recommendation Letter uploads are required' } });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });

    if (user.role === 'organization' && user.orgInfo?.status === 'approved') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Already an approved organization' } });
    }

    const nrcNumberNormalized = normalizeNrc(nrcNumber);
    const duplicate = await User.findOne({
      _id: { $ne: user._id },
      'orgInfo.nrcNumber': nrcNumberNormalized,
      'orgInfo.status': { $in: ['pending', 'approved'] },
    });
    if (duplicate) {
      return res.status(400).json({ error: { code: 'DUPLICATE', message: 'An application with this NRC Number is already pending or approved' } });
    }

    user.orgInfo = {
      organizationName: String(organizationName).trim(),
      organizationType,
      operatingLevel,
      township: String(township).trim(),
      officialEmail: String(officialEmail).trim(),
      websiteOrSocialUrl: websiteOrSocialUrl ? String(websiteOrSocialUrl).trim() : undefined,
      representativeName: String(representativeName).trim(),
      phoneNumber: String(phoneNumber).trim(),
      residentialAddress: String(residentialAddress).trim(),
      nrcNumber: nrcNumberNormalized,
      nrcFrontImage: `/uploads/kyc/${nrcFrontFile.filename}`,
      nrcBackImage: `/uploads/kyc/${nrcBackFile.filename}`,
      recommendationLetterImage: `/uploads/kyc/${recFile.filename}`,
      agreedToTerms: true,
      status: 'pending',
      submittedAt: new Date(),
      reviewedBy: undefined,
      reviewedAt: undefined,
      rejectionReason: undefined,
    };
    await user.save();

    res.json({ user: user.toJSON() });
  } catch (err) {
    next(err);
  }
});

// Cancel a pending organization application (owner only) with 5-minute cooldown
router.post('/:id/org-application/cancel', auth, async (req, res, next) => {
  try {
    if (String(req.user._id) !== String(req.params.id)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only cancel your own application.' } });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    if (!user.orgInfo || user.orgInfo.status !== 'pending') {
      return res.status(400).json({ error: { code: 'NOT_PENDING', message: 'No pending organization application to cancel.' } });
    }
    if (user.orgInfo.status === 'approved') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Organization already approved; cannot cancel.' } });
    }

    const COOLDOWN_MS = 5 * 60 * 1000;
    const submittedAt = user.orgInfo.submittedAt ? new Date(user.orgInfo.submittedAt).getTime() : Date.now();
    const cancelAllowedAt = submittedAt + COOLDOWN_MS;
    const now = Date.now();
    if (now < cancelAllowedAt) {
      const remainingSec = Math.ceil((cancelAllowedAt - now) / 1000);
      const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
      const ss = String(remainingSec % 60).padStart(2, '0');
      return res.status(429).json({
        error: {
          code: 'COOLDOWN',
          message: `Please wait ${mm}:${ss} before cancelling.`,
          remainingSeconds: remainingSec,
          remainingMs: cancelAllowedAt - now,
        },
      });
    }

    user.orgInfo = undefined;
    user.markModified('orgInfo');
    await user.save();

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Upload/update profile avatar (single image)
router.patch('/me/avatar', auth, (req, res, next) => {
  const avatarStorage = multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
    },
  });
  const uploadAvatar = multer({
    storage: avatarStorage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (!/\.(jpg|jpeg|png|webp)$/i.test(path.extname(file.originalname))) {
        return cb(new Error('Only jpg/png/webp allowed'));
      }
      cb(null, true);
    },
  }).single('avatar');
  uploadAvatar(req, res, async (err) => {
    if (err) return next(err);
    try {
      if (!req.file) {
        return res.status(400).json({ error: { code: 'VALIDATION', message: 'Avatar image is required' } });
      }
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
      user.avatarUrl = `/uploads/${req.file.filename}`;
      await user.save();
      res.json({ user: user.toJSON() });
    } catch (e) {
      next(e);
    }
  });
});

// Update name with 7-day cooldown
router.patch('/me/name', auth, async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'Name is required' } });
    }
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });

    const now = new Date();
    if (user.lastNameChangedAt) {
      const diffDays = (now - new Date(user.lastNameChangedAt)) / (1000 * 60 * 60 * 24);
      if (diffDays < 7) {
        const remainingDays = Math.ceil(7 - diffDays);
        return res.status(403).json({
          error: {
            code: 'NAME_COOLDOWN',
            message: `You can change your name again in ${remainingDays} day(s)`,
            remainingDays,
          },
        });
      }
    }

    user.name = name.trim();
    user.lastNameChangedAt = now;
    await user.save();
    res.json({ user: user.toJSON() });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
