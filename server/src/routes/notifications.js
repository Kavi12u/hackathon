const router = require('express').Router();
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

router.get('/', auth, async (req, res, next) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50);
    const decorated = notifications.map((n) => {
      const d = n.toJSON();
      return { ...d, id: String(d._id), isRead: !!d.readAt, title: d.message };
    });
    res.json({
      notifications: decorated,
      unreadCount: decorated.filter((n) => !n.isRead).length,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', auth, async (req, res, next) => {
  try {
    await Notification.updateOne({ _id: req.params.id, userId: req.user._id }, { readAt: new Date() });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
