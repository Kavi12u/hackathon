module.exports = function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: { code: 'VALIDATION', message: Object.values(err.errors).map((e) => e.message).join('; ') } });
  }
  if (err.code === 11000) {
    return res.status(400).json({ error: { code: 'DUPLICATE', message: 'Already exists' } });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: { code: 'BAD_ID', message: 'Invalid id' } });
  }
  res.status(err.status || 500).json({ error: { code: err.code || 'SERVER', message: err.message || 'Server error' } });
};
