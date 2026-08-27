require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const app = express();

// Serialize virtuals (incl. `id`) on every model while preserving per-schema transforms
mongoose.plugin((schema) => {
  const prev = schema.options.toJSON || {};
  schema.options.toJSON = { ...prev, virtuals: true };
});

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/v1/health', (req, res) => res.json({ ok: true }));

app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/users', require('./routes/users'));
app.use('/api/v1/events', require('./routes/events'));
app.use('/api/v1/posts', require('./routes/posts'));
app.use('/api/v1', require('./routes/comments'));
app.use('/api/v1/notifications', require('./routes/notifications'));
app.use('/api/v1/uploads', require('./routes/uploads'));
app.use('/api/v1/admin', require('./routes/admin'));
app.use('/api/v1/eco-assistant', require('./routes/eco-assistant'));

app.use(require('./middleware/error'));

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/greenpulse')
  .then(() => {
    app.listen(PORT, () => console.log(`Eco Link API on :${PORT}`));
  })
  .catch((err) => {
    console.error('Mongo connection failed:', err.message);
    process.exit(1);
  });
