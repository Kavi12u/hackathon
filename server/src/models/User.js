const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['volunteer', 'organization', 'admin'], default: 'volunteer' },
    avatarUrl: String,
    orgInfo: {
      orgName: String,
      orgType: { type: String, enum: ['forestry', 'city_committee', 'ngo', 'other'] },
      description: String,
      website: String,
      contactEmail: String,
      contactName: String,
      approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'] },
      rejectionReason: String,
    },
    suspended: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  virtuals: true,
  transform(doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
