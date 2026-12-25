const mongoose = require('mongoose');

const heroSlideSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['event', 'custom'], required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
    badgeEn: { type: String, trim: true },
    badgeMy: { type: String, trim: true },
    locationEn: { type: String, trim: true },
    locationMy: { type: String, trim: true },
    titleEn: { type: String, trim: true },
    titleMy: { type: String, trim: true },
    metaEn: { type: String, trim: true },
    metaMy: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
    targetUrl: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    order: { type: Number, required: true, min: 1, max: 4 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('HeroSlide', heroSlideSchema);
