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
      organizationName: { type: String, trim: true },
      organizationType: {
        type: String,
        enum: ['NGO', 'CBO', 'Social/Rescue Group', 'Environmental Group', 'Other'],
        trim: true,
      },
      operatingLevel: {
        type: String,
        enum: ['Township', 'District', 'State-Region', 'Union'],
        trim: true,
      },
      township: { type: String, trim: true },
      officialEmail: { type: String, trim: true },
      websiteOrSocialUrl: { type: String, trim: true },
      representativeName: { type: String, trim: true },
      phoneNumber: { type: String, trim: true },
      residentialAddress: { type: String, trim: true },
      nrcNumber: { type: String, trim: true },
      nrcFrontImage: { type: String },
      nrcBackImage: { type: String },
      recommendationLetterImage: { type: String },
      agreedToTerms: { type: Boolean, default: false },
      status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
      submittedAt: { type: Date },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reviewedAt: { type: Date },
      rejectionReason: { type: String, trim: true },
    },
    suspended: { type: Boolean, default: false },
    lastNameChangedAt: { type: Date },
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
