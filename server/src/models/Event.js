const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    targetDate: { type: Date, required: true },
    quota: { type: Number, required: true, min: 1 },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      address: String,
    },
    status: {
      type: String,
      enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
      default: 'upcoming',
    },
    tags: [String],
    coverImage: String,
    gallery: [{ type: String }],
    approved: { type: Boolean, default: true },
    metricType: { type: String, enum: ['hours', 'items'], default: 'hours' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    participants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        joinedAt: { type: Date, default: Date.now },
        requestedAt: { type: Date },
        status: { type: String, enum: ['joined', 'pending', 'in_progress', 'completed', 'rejected'], default: 'joined' },
      },
    ],
  },
  { timestamps: true }
);

eventSchema.virtual('participantCount').get(function () {
  return this.participants ? this.participants.filter((p) => p.status === 'joined').length : 0;
});

eventSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Event', eventSchema);
