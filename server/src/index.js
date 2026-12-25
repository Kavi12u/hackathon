require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const app = express();

// 1. Security & basic middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || '*',
}));

app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

// 2. Block direct access to private KYC files
// ဒီ route ကို public static middleware မတိုင်ခင် ထားရပါမယ်။
app.use('/uploads/kyc', (req, res) => {
  return res.status(403).json({
    error: {
      code: 'FORBIDDEN',
      message: 'Direct access to KYC files is restricted',
    },
  });
});

// 3. Serve public uploaded images
// ဒီ path က index.js ရဲ့ parent directory ထဲမှာ uploads folder ရှိတယ်လို့ ယူဆထားပါတယ်။
const uploadsPath = path.resolve(__dirname, '../uploads');

app.use('/uploads', express.static(uploadsPath));

console.log('Public uploads directory:', uploadsPath);

// Serialize virtuals
mongoose.plugin((schema) => {
  const prev = schema.options.toJSON || {};
  schema.options.toJSON = {
    ...prev,
    virtuals: true,
  };
});

// 4. Health check
app.get('/api/v1/health', (req, res) => {
  res.json({ ok: true });
});

// 5. API routes
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/users', require('./routes/users'));
app.use('/api/v1/events', require('./routes/events'));
app.use('/api/v1/posts', require('./routes/posts'));
app.use('/api/v1', require('./routes/comments'));
app.use('/api/v1/notifications', require('./routes/notifications'));
app.use('/api/v1/uploads', require('./routes/uploads').router);
app.use('/api/v1/hero-slides', require('./routes/heroSlides'));
app.use('/api/admin/hero-slides', require('./routes/heroSlides'));
app.use('/api/v1/admin', require('./routes/admin'));
app.use('/api/v1/eco-assistant', require('./routes/eco-assistant'));

// 6. Error handler
app.use(require('./middleware/error'));

// 7. Start server
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/greenpulse')
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Eco Link API on :${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Mongo connection failed:', err.message);
    process.exit(1);
  });