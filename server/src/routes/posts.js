const router = require('express').Router();
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

const REACTIONS = ['like', 'celebrate', 'insightful'];

function decorate(post) {
  const p = post.toJSON();
  const a = p.authorId && typeof p.authorId === 'object' ? p.authorId : null;
  const r = p.reactions || {};
  return {
    ...p,
    id: String(p._id),
    userId: a ? a.id || String(a._id) : String(p.authorId),
    userName: a?.name || 'Member',
    userAvatar: a?.avatarUrl || a?.avatar,
    userRole: a?.role,
    photos: p.photosUrls || [],
    reactions: {
      like: (r.like || []).map(String),
      celebrate: (r.celebrate || []).map(String),
      insightful: (r.insightful || []).map(String),
    },
    linkedEventId: p.eventId && typeof p.eventId === 'object' ? p.eventId.id : p.eventId ? String(p.eventId) : null,
    linkedEventTitle: p.eventId && typeof p.eventId === 'object' ? p.eventId.title : undefined,
    comments: (p.comments || []).map((c) => ({
      id: String(c._id),
      text: c.text,
      createdAt: c.createdAt,
      userName: c.user?.name || 'Member',
      userAvatar: c.user?.avatarUrl || c.user?.avatar,
    })),
  };
}

router.get('/', async (req, res, next) => {
  try {
    const q = {};
    if (req.query.eventId) q.eventId = req.query.eventId;
    const posts = await Post.find(q)
      .sort({ createdAt: -1 })
      .populate('authorId', 'name avatarUrl role')
      .populate('eventId', 'title')
      .populate('comments.user', 'name avatarUrl');
    res.json({ posts: posts.map(decorate) });
  } catch (err) {
    next(err);
  }
});

router.post('/', auth, async (req, res, next) => {
  try {
    const post = await Post.create({
      authorId: req.user._id,
      eventId: req.body.eventId || req.body.linkedEventId || undefined,
      caption: req.body.caption,
      photosUrls: req.body.photosUrls || req.body.photos || [],
    });
    await post.populate([
      { path: 'authorId', select: 'name avatarUrl role' },
      { path: 'eventId', select: 'title' },
    ]);
    res.status(201).json({ post: decorate(post) });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/react', auth, async (req, res, next) => {
  try {
    if (!REACTIONS.includes(req.body.type)) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: `type must be one of ${REACTIONS.join(', ')}` } });
    }
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Post not found' } });
    const uid = String(req.user._id);
    const arr = post.reactions[req.body.type] || [];
    const idx = arr.findIndex((id) => String(id) === uid);
    if (idx >= 0) {
      arr.splice(idx, 1);
    } else {
      arr.push(req.user._id);
    }
    post.reactions[req.body.type] = arr;
    await post.save();
    if (idx < 0 && String(post.authorId) !== uid) {
      await Notification.create({
        userId: post.authorId,
        type: 'reaction',
        message: `${req.user.name} reacted to your post`,
        link: '/feed',
      });
    }
    await post.populate([
      { path: 'authorId', select: 'name avatarUrl role' },
      { path: 'eventId', select: 'title' },
      { path: 'comments.user', select: 'name avatarUrl' },
    ]);
    res.json({
      reactions: decorate(post).reactions,
      post: decorate(post),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/comments', auth, async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'Comment text is required' } });
    }
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Post not found' } });
    post.comments.push({ user: req.user._id, text: text.trim() });
    await post.save();
    await post.populate([
      { path: 'authorId', select: 'name avatarUrl role' },
      { path: 'eventId', select: 'title' },
      { path: 'comments.user', select: 'name avatarUrl' },
    ]);
    if (String(post.authorId) !== String(req.user._id)) {
      await Notification.create({
        userId: post.authorId,
        type: 'comment',
        message: `${req.user.name} commented on your post`,
        link: '/feed',
      });
    }
    res.json({ post: decorate(post) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', auth, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Post not found' } });
    const owns = String(post.authorId) === String(req.user._id);
    if (!owns && req.user.role !== 'admin') return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not your post' } });
    await post.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', auth, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Post not found' } });
    const owns = String(post.authorId) === String(req.user._id);
    if (!owns && req.user.role !== 'admin') return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not your post' } });

    if (req.body.caption !== undefined) post.caption = req.body.caption.trim();
    if (req.body.photosUrls !== undefined) post.photosUrls = req.body.photosUrls;

    await post.save();
    await post.populate([
      { path: 'authorId', select: 'name avatarUrl role' },
      { path: 'eventId', select: 'title' },
      { path: 'comments.user', select: 'name avatarUrl' },
    ]);
    res.json({ post: decorate(post) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
