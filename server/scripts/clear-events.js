const mongoose = require('mongoose');
const Event = require('../src/models/Event');

async function clear() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/greenpulse');
  const result = await Event.deleteMany({});
  console.log(`Deleted ${result.deletedCount} events`);
  await mongoose.disconnect();
}

clear().catch((e) => {
  console.error(e);
  process.exit(1);
});
