const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const ProgressEntry = require('../models/ProgressEntry');
const Notification = require('../models/Notification');
const { auth, optionalAuth, requireApprovedOrg, requireRole } = require('../middleware/auth');

const MAX_IMAGES = 4;

function normalizeId(val) {
  if (val && typeof val === 'object') {
    return String(val._id || val.id);
  }
  return String(val);
}

const uploadStorage = multer.diskStorage({
  destination: path.join(__dirname, '../uploads'),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const eventUpload = multer({
  storage: uploadStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/\.(jpg|jpeg|png|webp)$/i.test(path.extname(file.originalname))) {
      return cb(new Error('Only jpg/png/webp allowed'));
    }
    cb(null, true);
  },
});

async function notify(userId, type, message, link) {
  await Notification.create({ userId, type, message, link });
}

// Shape event docs for the UI: flat orgName/address/lat/lng, isJoined,
// userParticipationStatus, optional distance. createdBy flattened to id string.
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function decorate(event, userId, geo) {
  const e = typeof event.toJSON === 'function' ? event.toJSON() : event;
  const creator = e.createdBy && typeof e.createdBy === 'object' ? e.createdBy : null;
  const out = {
    ...e,
    id: String(e._id),
    createdBy: creator ? creator.id || String(creator._id) : String(e.createdBy),
    organizer: creator ? { name: creator.name, avatarUrl: creator.avatarUrl || creator.orgInfo?.avatarUrl } : undefined,
    orgName: creator?.orgInfo?.orgName || creator?.name || 'Eco Link',
    orgAvatar: creator?.orgInfo?.avatarUrl || creator?.avatarUrl || undefined,
    address: e.location?.address,
    lat: e.location?.lat,
    lng: e.location?.lng,
  };
  if (userId) {
    const mine = (e.participants || []).find((p) => {
      const pid = p.user && typeof p.user === 'object' ? p.user._id || p.user.id : p.user;
      return String(pid) === String(userId);
    });
    out.isJoined = !!mine;
    out.userParticipationStatus = mine ? mine.status : null;
    out.userParticipationRequestedAt = mine && mine.requestedAt ? mine.requestedAt.toISOString() : null;
  }
  if (geo && out.lat && out.lng) {
    out.distance = haversineKm(geo.lat, geo.lng, out.lat, out.lng);
  }
  return out;
}

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { lat, lng, radius, status } = req.query;
    const q = {};
    if (status && status !== 'all') q.status = status;
    let events = await Event.find(q)
      .sort({ targetDate: 1 })
      .populate('createdBy', 'name avatarUrl orgInfo');
    if (lat && lng && radius) {
      events = events.filter(
        (e) =>
          e.location.lat &&
          haversineKm(Number(lat), Number(lng), e.location.lat, e.location.lng) <= Number(radius)
      );
    }
    const geo = lat && lng ? { lat: Number(lat), lng: Number(lng) } : null;
    res.json({ events: events.map((e) => decorate(e, req.user?._id, geo)) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('createdBy', 'name avatarUrl orgInfo');
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    res.json({ event: decorate(event, req.user?._id) });
  } catch (err) {
    next(err);
  }
});

router.post('/', auth, requireApprovedOrg, async (req, res, next) => {
  try {
    const { title, description, targetDate, quota, tags, metricType } = req.body;
    // Accept either nested location or flat lat/lng/address from the UI form
    const location = req.body.location
      ? req.body.location
      : { lat: Number(req.body.lat), lng: Number(req.body.lng), address: req.body.address };
    const event = await Event.create({
      title,
      description,
      targetDate,
      quota,
      location,
      tags,
      metricType,
      coverImage: req.body.coverImage,
      gallery: req.body.gallery || [],
      createdBy: req.user._id,
    });
    res.status(201).json({ event: decorate(event, req.user._id) });
  } catch (err) {
    next(err);
  }
});

function ownsOrAdmin(user, event) {
  const cid = typeof event.createdBy === 'object' ? event.createdBy._id : event.createdBy;
  return user.role === 'admin' || String(cid) === String(user._id);
}

router.patch('/:id', auth, requireApprovedOrg, eventUpload.array('files', MAX_IMAGES), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    if (!ownsOrAdmin(req.user, event)) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not your event' } });

    // Merge retained existing images with newly uploaded files, capped at MAX_IMAGES
    let retainedImages = [];
    try {
      retainedImages = JSON.parse(req.body.existingImages || '[]');
      if (!Array.isArray(retainedImages)) retainedImages = [];
    } catch {
      retainedImages = [];
    }
    const uploadedUrls = (req.files || []).map((f) => `/uploads/${f.filename}`);
    const mergedGallery = [...retainedImages, ...uploadedUrls].slice(0, MAX_IMAGES);

    const allowed = ['title', 'description', 'status', 'metricType', 'coverImage'];
    for (const k of allowed) if (req.body[k] !== undefined) event[k] = req.body[k];
    if (req.body.targetDate !== undefined && req.body.targetDate !== '') event.targetDate = new Date(req.body.targetDate);
    if (req.body.quota !== undefined) event.quota = Number(req.body.quota);
    if (req.body.location) event.location = JSON.parse(req.body.location);
    event.gallery = mergedGallery;
    // Prefer first merged image as cover; keep existing cover when gallery is empty
    if (mergedGallery.length > 0) {
      event.coverImage = mergedGallery[0];
    } else if (req.body.coverImage !== undefined && req.body.coverImage !== "") {
      event.coverImage = req.body.coverImage;
    }
    if (req.body.tags !== undefined) {
      event.tags = String(req.body.tags).split(",").map((t) => t.trim()).filter(Boolean);
    }
    await event.save();
    if (req.body.status === 'cancelled') {
      for (const p of event.participants) await notify(p.user, 'event_cancelled', `Event "${event.title}" was cancelled`, `/events/${event.id}`);
    }
    res.json({ event: decorate(event, req.user._id) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', auth, requireRole('organization', 'admin'), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    if (!ownsOrAdmin(req.user, event)) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not your event' } });
    await event.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/join', auth, async (req, res, next) => {
  try {
    if (req.user.role === 'organization') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Organizers cannot join events as volunteers.' } });
    }
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    if (String(event.createdBy) === String(req.user._id)) {
      return res.status(400).json({ error: { code: 'IS_ORGANIZER', message: 'Organizers cannot join their own event as a volunteer' } });
    }
    if (event.status !== 'upcoming') return res.status(400).json({ error: { code: 'CLOSED', message: 'Event not open for joining' } });
    if (event.participants.some((p) => String(p.user) === String(req.user._id))) {
      const existing = event.participants.find((p) => String(p.user) === String(req.user._id));
      return res.status(400).json({ error: { code: 'ALREADY_JOINED', message: `Already ${existing.status}` } });
    }
    const approvedCount = event.participants.filter((p) => p.status === 'joined').length;
    if (approvedCount >= event.quota) {
      return res.status(400).json({ error: { code: 'FULL', message: 'Volunteer quota reached' } });
    }
    event.participants.push({ user: req.user._id, status: 'pending', requestedAt: new Date() });
    await event.save();
    await notify(event.createdBy, 'volunteer_request', `${req.user.name} requested to join "${event.title}"`, `/events/${event.id}`);
    res.json({
      participantCount: approvedCount,
      userParticipationStatus: 'pending',
      userParticipationRequestedAt: new Date().toISOString(),
      event: decorate(event, req.user._id),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/leave', auth, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    if (String(event.createdBy) === String(req.user._id)) {
      return res.status(400).json({ error: { code: 'IS_ORGANIZER', message: 'Organizers cannot leave their own event' } });
    }
    event.participants = event.participants.filter((p) => String(p.user) !== String(req.user._id));
    await event.save();
    const approvedCount = event.participants.filter((p) => p.status === 'joined').length;
    res.json({
      participantCount: approvedCount,
      userParticipationStatus: null,
      event: decorate(event, req.user._id),
    });
  } catch (err) {
    next(err);
  }
});

// Cancel a pending join request (volunteer only) with 5-minute cooldown
router.delete('/:id/join-request', auth, async (req, res, next) => {
  try {
    if (req.user.role === 'organization') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Organizers cannot cancel join requests.' } });
    }
    const COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    const participant = event.participants.find((p) => String(p.user) === String(req.user._id));
    if (!participant) {
      return res.status(400).json({ error: { code: 'NOT_JOINED', message: 'You have not requested to join this event.' } });
    }
    if (participant.status !== 'pending') {
      return res.status(400).json({ error: { code: 'NOT_PENDING', message: 'Only pending requests can be cancelled.' } });
    }
    const requestedAt = participant.requestedAt ? new Date(participant.requestedAt).getTime() : Date.now();
    const elapsed = Date.now() - requestedAt;
    if (elapsed < COOLDOWN_MS) {
      const remainingMs = COOLDOWN_MS - elapsed;
      const remainingSec = Math.ceil(remainingMs / 1000);
      const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
      const ss = String(remainingSec % 60).padStart(2, '0');
      return res.status(400).json({
        error: {
          code: 'COOLDOWN',
          message: `Please wait ${mm}:${ss} before cancelling.`,
          remainingMs,
          remainingSec,
        },
      });
    }
    event.participants = event.participants.filter((p) => String(p.user) !== String(req.user._id));
    await event.save();
    await notify(event.createdBy, 'volunteer_request_cancelled', `${req.user.name} cancelled their join request for "${event.title}"`, `/events/${event.id}`);
    const approvedCount = event.participants.filter((p) => p.status === 'joined').length;
    res.json({
      ok: true,
      participantCount: approvedCount,
      userParticipationStatus: null,
      userParticipationRequestedAt: null,
      event: decorate(event, req.user._id),
    });
  } catch (err) {
    next(err);
  }
});

// Get participants for organizer management
router.get('/:id/participants', auth, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('participants.user', 'name email avatarUrl role orgInfo createdAt');
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    if (String(event.createdBy) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only organizer can manage participants' } });
    }
    res.json({ participants: event.participants });
  } catch (err) {
    next(err);
  }
});

// Approve a participant
router.patch('/:eventId/participants/:userId/approve', auth, async (req, res, next) => {
  try {
    const targetId = normalizeId(req.params.userId);
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Invalid user id' } });
    }
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    if (String(event.createdBy) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only organizer can approve' } });
    }
    const participant = event.participants.id(targetId) || event.participants.find((p) => String(p.user && p.user._id || p.user) === String(targetId));
    if (!participant) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Participant not found' } });
    participant.status = 'joined';
    await event.save();
    await notify(targetId, 'request_approved', `Your request to join "${event.title}" was approved`, `/events/${event.id}`);
    const approvedCount = event.participants.filter((p) => p.status === 'joined').length;
    res.json({ ok: true, participantCount: approvedCount });
  } catch (err) {
    next(err);
  }
});

// Reject a participant
router.patch('/:eventId/participants/:userId/reject', auth, async (req, res, next) => {
  try {
    const targetId = normalizeId(req.params.userId);
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Invalid user id' } });
    }
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    if (String(event.createdBy) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only organizer can reject' } });
    }
    const participant = event.participants.id(targetId) || event.participants.find((p) => String(p.user && p.user._id || p.user) === String(targetId));
    if (!participant) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Participant not found' } });
    participant.status = 'rejected';
    await event.save();
    await notify(targetId, 'request_rejected', `Your request to join "${event.title}" was not approved`, `/events/${event.id}`);
    const approvedCount = event.participants.filter((p) => p.status === 'joined').length;
    res.json({ ok: true, participantCount: approvedCount });
  } catch (err) {
    next(err);
  }
});

function decorateProgress(entry, eventMetricType) {
  const e = entry.toJSON();
  const u = e.userId && typeof e.userId === 'object' ? e.userId : null;
  return {
    ...e,
    id: String(e._id),
    userId: u ? u.id || String(u._id) : String(e.userId),
    userName: u?.name || 'Volunteer',
    userAvatar: u?.avatarUrl || u?.avatar,
    photos: e.photosUrls || [],
    status: e.verified ? 'completed' : 'in_progress',
    metricType: eventMetricType,
  };
}

async function canViewProgress(user, eventId) {
  if (user.role === 'admin') return true;
  const event = await Event.findById(eventId);
  if (!event) return false;
  if (String(event.createdBy) === String(user._id)) return true;
  return event.participants.some((p) => String(p.user) === String(user._id));
}

router.post('/:id/progress', auth, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    const p = event.participants.find((pt) => String(pt.user) === String(req.user._id));
    if (!p) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not a participant' } });
    const entry = await ProgressEntry.create({
      eventId: event._id,
      userId: req.user._id,
      note: req.body.note,
      photosUrls: req.body.photosUrls || req.body.photos || [],
      metricValue: req.body.metricValue || 0,
    });
    p.status = req.body.status || 'in_progress';
    await event.save();
    await notify(event.createdBy, 'progress', `${req.user.name} logged progress on "${event.title}"`, `/events/${event.id}`);
    res.status(201).json({ progress: decorateProgress(await entry.populate('userId', 'name avatarUrl'), event.metricType) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/progress', auth, async (req, res, next) => {
  try {
    if (!(await canViewProgress(req.user, req.params.id))) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Join this event to view progress logs' } });
    }
    const event = await Event.findById(req.params.id);
    const entries = await ProgressEntry.find({ eventId: req.params.id })
      .sort({ createdAt: -1 })
      .populate('userId', 'name avatarUrl');
    res.json({ progress: entries.map((e) => decorateProgress(e, event?.metricType)) });
  } catch (err) {
    next(err);
  }
});

router.patch('/participations/:eventId/:userId/status', auth, requireRole('organization', 'admin'), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    if (!ownsOrAdmin(req.user, event)) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not your event' } });
    const p = event.participants.find((pt) => String(pt.user) === String(req.params.userId));
    if (!p) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Participant not found' } });
    p.status = req.body.status || 'completed';
    await event.save();
    if (p.status === 'completed') {
      await ProgressEntry.updateMany({ eventId: event._id, userId: p.user }, { verified: true });
      await notify(p.user, 'approval', `Your participation in "${event.title}" was verified`, `/events/${event.id}`);
    }
    res.json({ ok: true, event: decorate(event, req.user._id) });
  } catch (err) {
    next(err);
  }
});

// Get user profile for modal inspection
router.get('/user/:id/profile', async (req, res, next) => {
  try {
    const User = mongoose.model('User');
    const user = await User.findById(req.params.id).select('name email avatarUrl role orgInfo createdAt');
    if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    const eventsJoined = await Event.countDocuments({ 'participants.user': user._id, 'participants.status': 'joined' });
    const recentEvents = await Event.find({ 'participants.user': user._id, 'participants.status': 'joined' })
      .select('title status targetDate')
      .sort({ targetDate: -1 })
      .limit(5);
    res.json({ user, eventsJoined, recentEvents });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
