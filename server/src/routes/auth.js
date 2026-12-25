const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { sign, auth } = require('../middleware/auth');

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    // Validation patterns
    const nameRegex = /^[A-Za-z\s]{3,}$/;
    const phoneRegex = /^(09|\+?959)[0-9]{7,9}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{6,}$/;

    const errors = [];

    if (!name || !nameRegex.test(name.trim())) {
      errors.push({ field: 'name', message: 'Name must be at least 3 characters (alphabets/spaces only)' });
    }
    if (!phone || !phoneRegex.test(phone.trim())) {
      errors.push({ field: 'phone', message: 'ဖုန်းနံပါတ် ပုံစံ မမှန်ကန်ပါ (e.g. 09xxxxxxxx)' });
    }
    if (!email || !emailRegex.test(email.trim())) {
      errors.push({ field: 'email', message: 'Email format is invalid' });
    }
    if (!password || !passwordRegex.test(password)) {
      errors.push({ field: 'password', message: 'Password must be min 6 characters with 1 letter and 1 number' });
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: errors } });
    }

    // Check for existing email
    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: { code: 'DUPLICATE', message: 'Email already registered' } });
    }

    const user = new User({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      passwordHash: await bcrypt.hash(password, 10),
      role: 'volunteer',
    });
    await user.save();
    res.status(201).json({ user: user.toJSON(), token: sign(user) });
  } catch (err) {
    next(err);
  }
});

const ROLE_LABELS = {
  volunteer: { en: 'Volunteer', my: 'စေတနာ့ဝန်ထမ်း' },
  organization: { en: 'Organizer', my: 'ဦးစီးကျင်းပသူ' },
};

router.post('/login', async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(401).json({ error: { code: 'BAD_CREDENTIALS', message: 'Invalid email or password' } });
    }
    if (user.suspended) return res.status(403).json({ error: { code: 'SUSPENDED', message: 'Account suspended' } });

    // Admin always logs in as admin, regardless of UI role selector
    if (user.role === 'admin') {
      return res.json({ user: user.toJSON(), token: sign(user) });
    }

    const selected = role === 'organization' ? 'organization' : 'volunteer';
    const isOrganizerRole = user.role === 'organization' || user.role === 'admin';

    if (selected === 'volunteer' && isOrganizerRole) {
      return res.status(403).json({
        error: {
          code: 'ROLE_MISMATCH',
          message: `This account is registered as an Organizer. Please select Organizer to log in.`,
        },
      });
    }
    if (selected === 'organization' && user.role === 'volunteer') {
      return res.status(403).json({
        error: {
          code: 'ROLE_MISMATCH',
          message: `This account is registered as a Volunteer. Please select Volunteer to log in.`,
        },
      });
    }

    res.json({ user: user.toJSON(), token: sign(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', auth, (req, res) => {
  res.json({ user: req.user.toJSON() });
});

module.exports = router;
