const router = require('express').Router();
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const ORG_TYPES = ['forestry', 'city_committee', 'ngo', 'other'];

// Apply for organization status (any authenticated user, overwrites previous application)
router.patch('/me/apply-org', auth, async (req, res, next) => {
  try {
    const { orgName, orgType, contactEmail, website, contactName, mission } = req.body;
    if (!orgName || !orgType || !mission) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'orgName, orgType and mission are required' } });
    }
    if (!ORG_TYPES.includes(orgType)) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: `orgType must be one of ${ORG_TYPES.join(', ')}` } });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });

    if (user.role === 'organization' && user.orgInfo?.approvalStatus === 'approved') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Already an approved organization' } });
    }

    user.orgInfo = {
      orgName: String(orgName).trim(),
      orgType,
      description: String(mission).trim(),
      website: website ? String(website).trim() : undefined,
      contactEmail: contactEmail ? String(contactEmail).trim() : user.email,
      contactName: contactName ? String(contactName).trim() : user.name,
      approvalStatus: 'pending',
      rejectionReason: undefined,
    };
    await user.save();

    res.json({ user: user.toJSON() });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
