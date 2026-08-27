const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
    body: { type: String, required: true },
    reactions: {
      like: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      celebrate: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      insightful: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    },
    editedAt: Date,
  },
  { timestamps: true }
);

commentSchema.index({ eventId: 1, createdAt: 1 });

module.exports = mongoose.model('Comment', commentSchema);
