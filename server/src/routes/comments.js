const router = require('express').Router();
const Comment = require('../models/Comment');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

const REACTIONS = ['like', 'celebrate', 'insightful'];

function decorate(comment) {
  const c = comment.toJSON();
  const a = c.authorId && typeof c.authorId === 'object' ? c.authorId : null;
  const r = c.reactions || {};
  return {
    ...c,
    id: String(c._id),
    content: c.body,
    parentId: c.parentId ? String(c.parentId) : null,
    userName: a?.name || 'Member',
    userAvatar: a?.avatarUrl || a?.avatar,
    userRole: a?.role,
    reactions: {
      like: (r.like || []).map(String),
      celebrate: (r.celebrate || []).map(String),
      insightful: (r.insightful || []).map(String),
    },
  };
}

router.get('/events/:eventId/comments', async (req, res, next) => {
  try {
    const comments = await Comment.find({ eventId: req.params.eventId })
      .sort({ createdAt: 1 })
      .populate('authorId', 'name avatarUrl role');
    res.json({ comments: comments.map(decorate) });
  } catch (err) {
    next(err);
  }
});

router.post('/events/:eventId/comments', auth, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    const comment = await Comment.create({
      eventId: event._id,
      authorId: req.user._id,
      parentId: req.body.parentId || null,
      body: req.body.body || req.body.content,
    });
    if (String(event.createdBy) !== String(req.user._id)) {
      await Notification.create({
        userId: event.createdBy,
        type: 'comment',
        message: `${req.user.name} commented on "${event.title}"`,
        link: `/events/${event.id}`,
      });
    }
    await comment.populate('authorId', 'name avatarUrl role');
    res.status(201).json({ comment: decorate(comment) });
  } catch (err) {
    next(err);
  }
});

router.post('/comments/:id/react', auth, async (req, res, next) => {
  try {
    if (!REACTIONS.includes(req.body.type)) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: `type must be one of ${REACTIONS.join(', ')}` } });
    }
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Comment not found' } });
    const uid = String(req.user._id);
    const arr = comment.reactions[req.body.type] || [];
    const idx = arr.findIndex((id) => String(id) === uid);
    if (idx >= 0) {
      arr.splice(idx, 1);
    } else {
      arr.push(req.user._id);
    }
    comment.reactions[req.body.type] = arr;
    await comment.save();
    await comment.populate('authorId', 'name avatarUrl role');
    res.json({ reactions: decorate(comment).reactions, comment: decorate(comment) });
  } catch (err) {
    next(err);
  }
});

router.delete('/comments/:id', auth, async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Comment not found' } });
    const owns = String(comment.authorId) === String(req.user._id);
    if (!owns && req.user.role !== 'admin') return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not your comment' } });
    await comment.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
