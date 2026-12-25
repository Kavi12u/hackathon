const router = require('express').Router();
const User = require('../models/User');
const Event = require('../models/Event');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { auth, requireRole } = require('../middleware/auth');

router.use(auth, requireRole('admin'));

router.get('/stats', async (req, res, next) => {
  try {
    const [totalUsers, pendingOrgs, totalEvents, totalPosts] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ 'orgInfo.approvalStatus': 'pending' }),
      Event.countDocuments(),
      Post.countDocuments(),
    ]);
    res.json({ totalUsers, pendingOrgs, totalEvents, totalPosts });
  } catch (err) {
    next(err);
  }
});

router.get('/orgs/pending', async (req, res, next) => {
  try {
    const orgs = await User.find({ 'orgInfo.status': 'pending' }).select('name email orgInfo createdAt');
    res.json({ orgs, pendingOrgs: orgs });
  } catch (err) {
    next(err);
  }
});

router.patch('/orgs/:id/approve', async (req, res, next) => {
  try {
    const org = await User.findByIdAndUpdate(
      req.params.id,
      {
        role: 'organization',
        'orgInfo.status': 'approved',
        'orgInfo.reviewedBy': req.user._id,
        'orgInfo.reviewedAt': new Date(),
        'orgInfo.rejectionReason': undefined,
      },
      { new: true }
    ).select('-passwordHash');
    if (!org) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Org not found' } });
    res.json({ org });
  } catch (err) {
    next(err);
  }
});

router.patch('/orgs/:id/reject', async (req, res, next) => {
  try {
    const org = await User.findByIdAndUpdate(
      req.params.id,
      {
        role: 'volunteer',
        'orgInfo.status': 'rejected',
        'orgInfo.reviewedBy': req.user._id,
        'orgInfo.reviewedAt': new Date(),
        'orgInfo.rejectionReason': req.body.reason || 'Rejected by admin',
      },
      { new: true }
    ).select('-passwordHash');
    res.json({ org });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/suspend', async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { suspended: !!req.body.suspended }, { new: true }).select('-passwordHash');
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.patch('/moderation/events/:id', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });

    const allowed = ['title', 'description', 'targetDate', 'quota', 'status', 'tags', 'metricType', 'coverImage'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) event[k] = req.body[k];
    }
    if (req.body.location) event.location = req.body.location;

    await event.save();
    res.json({ event: event.toJSON() });
  } catch (err) {
    next(err);
  }
});

router.delete('/moderation/events/:id', async (req, res, next) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/moderation/posts/:id', async (req, res, next) => {
  try {
    await Post.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/moderation/posts', async (req, res, next) => {
  try {
    const { caption, photosUrls } = req.body;
    if (!caption || !caption.trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'Caption is required' } });
    }
    const post = await Post.create({
      authorId: req.user._id,
      caption: caption.trim(),
      photosUrls: photosUrls || [],
    });
    await post.populate('authorId', 'name avatarUrl role');
    const p = post.toJSON();
    const a = p.authorId && typeof p.authorId === 'object' ? p.authorId : null;
    res.status(201).json({
      post: {
        ...p,
        id: String(p._id),
        userId: a ? a.id || String(a._id) : String(p.authorId),
        userName: a?.name || 'Admin',
        userAvatar: a?.avatarUrl || a?.avatar,
        userRole: a?.role,
        photos: p.photosUrls || [],
        reactions: { like: [], celebrate: [], insightful: [] },
        comments: [],
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/moderation/posts/:id', async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Post not found' } });

    const allowed = ['caption', 'photosUrls'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) post[k] = req.body[k];
    }

    await post.save();
    await post.populate('authorId', 'name avatarUrl role');
    const p = post.toJSON();
    const a = p.authorId && typeof p.authorId === 'object' ? p.authorId : null;
    res.json({
      post: {
        ...p,
        id: String(p._id),
        userId: a ? a.id || String(a._id) : String(p.authorId),
        userName: a?.name || 'Admin',
        userAvatar: a?.avatarUrl || a?.avatar,
        userRole: a?.role,
        photos: p.photosUrls || [],
      },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/moderation/comments/:id', async (req, res, next) => {
  try {
    await Comment.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
