const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { auth, requireRole } = require('../middleware/auth');
const HeroSlide = require('../models/HeroSlide');
const Event = require('../models/Event');

const UPLOAD_DIR = path.join(__dirname, '../uploads');
const SLIDE_DIR = path.join(UPLOAD_DIR, 'hero-slides');

fs.mkdirSync(SLIDE_DIR, { recursive: true });

const slideStorage = multer.diskStorage({
  destination: SLIDE_DIR,
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const slideUpload = multer({
  storage: slideStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/\.(jpg|jpeg|png|webp)$/i.test(path.extname(file.originalname))) {
      return cb(new Error('Only jpg/png/webp allowed'));
    }
    cb(null, true);
  },
}).fields([{ name: 'image', maxCount: 1 }, { name: 'file', maxCount: 1 }]);

function getUploadedFile(req) {
  const files = req.files || {};
  return files.image?.[0] || files.file?.[0] || null;
}

// Default fallback slides (EN/MY) shown when no hero slides are configured in the DB.
const DEFAULT_SLIDES = [
  {
    mode: 'custom',
    badgeEn: 'ACTIVE EVENT', badgeMy: 'ACTIVE EVENT',
    locationEn: 'Pyin Oo Lwin', locationMy: 'Pyin Oo Lwin',
    titleEn: 'Mandalay Greenery & Reforestation Drive', titleMy: 'Mandalay Greenery & Reforestation Drive',
    metaEn: '150 volunteers joined • 1,200 saplings planted • This Saturday', metaMy: '150 volunteers joined • 1,200 saplings planted • This Saturday',
    imageUrl: '/uploads/hero-slides/slide-1.jpeg',
    targetUrl: '/events',
    isActive: true,
    order: 1,
  },
  {
    mode: 'custom',
    badgeEn: 'ACTIVE EVENT', badgeMy: 'ACTIVE EVENT',
    locationEn: 'Nyaung Shwe', locationMy: 'Nyaung Shwe',
    titleEn: 'Inle Lake Coastal Cleanup', titleMy: 'Inle Lake Coastal Cleanup',
    metaEn: '90 volunteers joined • 450 kg waste removed • This Sunday', metaMy: '90 volunteers joined • 450 kg waste removed • This Sunday',
    imageUrl: '/uploads/hero-slides/slide-2.jpeg',
    targetUrl: '/events',
    isActive: true,
    order: 2,
  },
  {
    mode: 'custom',
    badgeEn: 'ACTIVE EVENT', badgeMy: 'ACTIVE EVENT',
    locationEn: 'Yangon', locationMy: 'Yangon',
    titleEn: 'Yangon Urban Garden Workshop', titleMy: 'Yangon Urban Garden Workshop',
    metaEn: '60 volunteers joined • 200 garden beds built • Next weekend', metaMy: '60 volunteers joined • 200 garden beds built • Next weekend',
    imageUrl: '/uploads/hero-slides/slide-3.jpeg',
    targetUrl: '/events',
    isActive: true,
    order: 3,
  },
  {
    mode: 'custom',
    badgeEn: 'ACTIVE EVENT', badgeMy: 'ACTIVE EVENT',
    locationEn: 'Mawlamyine', locationMy: 'Mawlamyine',
    titleEn: 'Mawlamyine Mangrove Planting', titleMy: 'Mawlamyine Mangrove Planting',
    metaEn: '110 volunteers joined • 800 mangrove saplings planted • Next month', metaMy: '110 volunteers joined • 800 mangrove saplings planted • Next month',
    imageUrl: '/uploads/hero-slides/slide-4.jpeg',
    targetUrl: '/events',
    isActive: true,
    order: 4,
  },
];

function toSlideDoc(slide) {
  return {
    mode: slide.mode || 'custom',
    eventId: slide.eventId || null,
    badgeEn: slide.badgeEn || '',
    badgeMy: slide.badgeMy || '',
    locationEn: slide.locationEn || '',
    locationMy: slide.locationMy || '',
    titleEn: slide.titleEn || '',
    titleMy: slide.titleMy || '',
    metaEn: slide.metaEn || '',
    metaMy: slide.metaMy || '',
    imageUrl: slide.imageUrl || '',
    targetUrl: slide.targetUrl || '/events',
    isActive: slide.isActive !== false,
    order: slide.order || 1,
  };
}

// Public: active hero slides sorted by order, fallback to defaults if empty
router.get('/', async (req, res, next) => {
  try {
    const slides = await HeroSlide.find({ isActive: true }).sort({ order: 1 }).lean();
    if (slides.length > 0) {
      return res.json({ slides: slides.map((s) => ({ ...s, id: String(s._id) })) });
    }
    return res.json({ slides: DEFAULT_SLIDES });
  } catch (err) {
    next(err);
  }
});

// Admin: save ordered array of slides (max 4)
router.put('/', auth, requireRole('admin'), async (req, res, next) => {
  try {
    const { slides } = req.body || {};
    if (!Array.isArray(slides)) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'slides must be an array' } });
    }
    if (slides.length > 4) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'Maximum 4 hero slides allowed' } });
    }
    const orders = slides.map((s) => s.order).filter(Boolean);
    const uniqueOrders = [...new Set(orders)];
    if (uniqueOrders.length !== orders.length || orders.some((o) => o < 1 || o > 4)) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'Each slide must have a unique order between 1 and 4' } });
    }
    for (const s of slides) {
      if (s.mode === 'event' && !s.eventId) {
        return res.status(400).json({ error: { code: 'VALIDATION', message: 'Event slides require an eventId' } });
      }
    }

    await HeroSlide.deleteMany({});
    const docs = slides.map((s) => toSlideDoc(s));
    if (docs.length > 0) {
      await HeroSlide.insertMany(docs, { ordered: false });
    }
    const saved = await HeroSlide.find({}).sort({ order: 1 }).lean();
    return res.json({ ok: true, slides: saved.map((s) => ({ ...s, id: String(s._id) })) });
  } catch (err) {
    next(err);
  }
});

// Admin: upload a single slide image
router.post('/upload', auth, requireRole('admin'), slideUpload, (req, res, next) => {
  const file = getUploadedFile(req);
  if (!file) {
    return res.status(400).json({ error: { code: 'VALIDATION', message: 'Image file is required' } });
  }
  res.status(201).json({ imageUrl: `/uploads/hero-slides/${file.filename}` });
});

// Alias under /api/admin/hero-slides/upload for admin clients
router.post('/admin/upload', auth, requireRole('admin'), slideUpload, (req, res, next) => {
  const file = getUploadedFile(req);
  if (!file) {
    return res.status(400).json({ error: { code: 'VALIDATION', message: 'Image file is required' } });
  }
  res.status(201).json({ imageUrl: `/uploads/hero-slides/${file.filename}` });
});

module.exports = router;
