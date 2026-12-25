const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const Post = require('../src/models/Post');
require('../src/models/ProgressEntry');
require('../src/models/Comment');
require('../src/models/Notification');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/greenpulse');
  await Promise.all(
    ['User', 'Event', 'ProgressEntry', 'Post', 'Comment', 'Notification'].map((m) =>
      mongoose.model(m).deleteMany({})
    )
  );

  const hash = (p) => bcrypt.hash(p, 10);

  // ── Users ──────────────────────────────────────────────────────────────
  const admin = await User.create({
    name: 'Admin',
    email: 'admin@greenpulse.io',
    passwordHash: await hash('admin123'),
    role: 'admin',
  });

  const org1 = await User.create({
    name: 'U Thein Aung',
    email: 'forestry@greenpulse.io',
    passwordHash: await hash('org123'),
    role: 'organization',
    orgInfo: {
      orgName: 'Yangon Forestry Department',
      orgType: 'forestry',
      description: 'Government-led urban reforestation and green corridor programs across Yangon.',
      approvalStatus: 'approved',
    },
  });

  const org2 = await User.create({
    name: 'Daw Khin Myo',
    email: 'ecoalliance@greenpulse.io',
    passwordHash: await hash('org123'),
    role: 'organization',
    orgInfo: {
      orgName: 'Eco Alliance Myanmar',
      orgType: 'ngo',
      description: 'Community-driven waste reduction, plastic-free campaigns, and coastal cleanups.',
      approvalStatus: 'approved',
    },
  });

  const org3 = await User.create({
    name: 'U Zaw Lin',
    email: 'greenfuture@greenpulse.io',
    passwordHash: await hash('org123'),
    role: 'organization',
    orgInfo: {
      orgName: 'Green Future Foundation',
      orgType: 'ngo',
      description: 'Eco-education workshops, composting programs, and community garden initiatives.',
      approvalStatus: 'approved',
    },
  });

  const vol1 = await User.create({
    name: 'Kaung Kaung',
    email: 'volunteer@greenpulse.io',
    passwordHash: await hash('vol123'),
    role: 'volunteer',
  });

  const vol2 = await User.create({
    name: 'Su Su',
    email: 'volunteer2@greenpulse.io',
    passwordHash: await hash('vol123'),
    role: 'volunteer',
  });

  const vol3 = await User.create({
    name: 'Myo Myo',
    email: 'volunteer3@greenpulse.io',
    passwordHash: await hash('vol123'),
    role: 'volunteer',
  });

  // ── Helper: dates ──────────────────────────────────────────────────────
  const daysFromNow = (d) => new Date(Date.now() + d * 864e5);
  const daysAgo = (d) => new Date(Date.now() - d * 864e5);

  // ── Events ─────────────────────────────────────────────────────────────
  const events = await Event.insertMany([
    {
      title: 'Inya Lake Reforestation & Sapling Planting',
      description:
        'Join us to plant 200 native shade saplings along the lakeside to boost urban green cover. Gardening gloves and basic tools provided. Meet at the Inya Lake Bund entrance gate at 7:00 AM. Water and snacks will be supplied throughout the morning session.',
      targetDate: daysFromNow(12),
      quota: 50,
      location: {
        lat: 16.8326,
        lng: 96.1472,
        address: 'Inya Lake Bund, Kamayut Township, Yangon',
      },
      tags: ['tree-planting', 'reforestation', 'urban-green'],
      metricType: 'items',
      coverImage: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org1._id,
      participants: [
        { user: vol1._id, status: 'joined' },
        { user: vol2._id, status: 'joined' },
        { user: vol3._id, status: 'pending' },
      ],
    },
    {
      title: 'Kandawgyi Park Plastic-Free Cleanup Drive',
      description:
        'Community-led weekend campaign focusing on clearing single-use plastics and waste from park pathways and shorelines. Bring your own reusable water bottle. Sorting stations will be set up for recyclables, compost, and landfill waste.',
      targetDate: daysFromNow(5),
      quota: 40,
      location: {
        lat: 16.7944,
        lng: 96.1633,
        address: 'Kandawgyi Nature Park, Mingalar Taungnyunt, Yangon',
      },
      tags: ['cleanup', 'plastic', 'park', 'community'],
      metricType: 'items',
      coverImage: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1621451459833-eecb8acdd703?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org2._id,
      participants: [
        { user: vol1._id, status: 'joined' },
        { user: vol2._id, status: 'joined' },
      ],
    },
    {
      title: 'Home Waste Sorting & Compost Workshop',
      description:
        'An interactive hands-on workshop teaching household organic composting and effective home waste recycling techniques. Participants will build a small compost bin to take home. Limited to 30 seats — register early.',
      targetDate: daysFromNow(21),
      quota: 30,
      location: {
        lat: 22.0352,
        lng: 96.4678,
        address: 'Pyin Oo Lwin Community Center, Pyin Oo Lwin',
      },
      tags: ['workshop', 'compost', 'education', 'recycling'],
      metricType: 'hours',
      coverImage: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1553522911-d4a3f2a2b32e?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org3._id,
      participants: [
        { user: vol3._id, status: 'joined' },
      ],
    },
    {
      title: 'Bogyoke Market Area Street Cleanup',
      description:
        'Early morning cleanup sweep around the Bogyoke Market perimeter and side streets. Focus on collecting litter, cigarette butts, and discarded packaging. Bags and grabbers provided. Finish with a group photo at the market entrance.',
      targetDate: daysFromNow(3),
      quota: 35,
      location: {
        lat: 16.7742,
        lng: 96.1567,
        address: 'Bogyoke Market Area, Lanmadaw Township, Yangon',
      },
      tags: ['cleanup', 'urban', 'street'],
      metricType: 'items',
      coverImage: 'https://images.unsplash.com/photo-1532601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1532601906990-b4d3fb778b09?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1611284775856-6863390ff54f?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org2._id,
      participants: [
        { user: vol1._id, status: 'joined' },
        { user: vol2._id, status: 'joined' },
        { user: vol3._id, status: 'joined' },
      ],
    },
    {
      title: 'Insein Township Community Garden Launch',
      description:
        'Help us transform an unused lot into a thriving community garden. We will build raised beds, plant native vegetables and herbs, and install a simple irrigation system. Great for families and first-time gardeners.',
      targetDate: daysFromNow(30),
      quota: 25,
      location: {
        lat: 16.852,
        lng: 96.128,
        address: 'Insein Township Park, Insein, Yangon',
      },
      tags: ['garden', 'urban-farming', 'community'],
      metricType: 'hours',
      coverImage: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org3._id,
      participants: [],
    },
    {
      title: 'Yangon Riverbank Native Plant Restoration',
      description:
        'Restoring a 200-meter stretch of eroding riverbank with vetiver grass and native mangrove saplings. Learn about riverbank ecology while making a tangible impact. Waders and gloves provided. Lunch included.',
      targetDate: daysFromNow(18),
      quota: 45,
      location: {
        lat: 16.785,
        lng: 96.15,
        address: 'Yangon Riverwalk, Botataung Township, Yangon',
      },
      tags: ['tree-planting', 'restoration', 'riverbank', 'mangrove'],
      metricType: 'items',
      coverImage: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1439066615861-d1af74d74000?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org1._id,
      participants: [
        { user: vol1._id, status: 'joined' },
      ],
    },
    {
      title: 'Plastic-Free Schools Education Workshop',
      description:
        'Interactive session for students and teachers on reducing single-use plastics in schools. Includes a DIY reusable bag making activity and a pledge wall. Open to all schools in the Dagon University area.',
      targetDate: daysFromNow(40),
      quota: 60,
      location: {
        lat: 16.867,
        lng: 96.198,
        address: 'Dagon University Campus, Dagon, Yangon',
      },
      tags: ['workshop', 'education', 'plastic', 'schools'],
      metricType: 'hours',
      coverImage: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org2._id,
      participants: [],
    },
    // ── Mandalay / Pyin Oo Lwin Events ─────────────────────────────────
    {
      title: 'Mandalay Moat Litter Cleanup Drive',
      description:
        'Join us for a morning cleanup around the historic Mandalay Moat. We will collect floating debris, plastic waste, and litter along the moat banks. Gloves, grabbers, and trash bags provided. Meet at the southwest corner of the moat near 78th Street. Water and snacks included.',
      targetDate: daysFromNow(7),
      quota: 40,
      location: {
        lat: 21.9725,
        lng: 96.089,
        address: 'Mandalay Moat, 78th Street, Mandalay',
      },
      tags: ['cleanup', 'water', 'urban', 'community'],
      metricType: 'items',
      coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1604187351574-c75ca79f5807?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org2._id,
      participants: [
        { user: vol1._id, status: 'joined' },
        { user: vol2._id, status: 'joined' },
      ],
    },
    {
      title: 'Pyin Oo Lwin Botanical Garden Tree Planting Initiative',
      description:
        'A tree planting event at the National Kandawgyi Gardens in Pyin Oo Lwin. Volunteers will plant 150 native flowering trees along garden trails to restore canopy cover and support pollinator habitats. Tools, saplings, and refreshments provided. Suitable for all ages.',
      targetDate: daysFromNow(14),
      quota: 35,
      location: {
        lat: 22.0336,
        lng: 96.4453,
        address: 'National Kandawgyi Gardens, Pyin Oo Lwin',
      },
      tags: ['tree-planting', 'botanical', 'reforestation', 'garden'],
      metricType: 'items',
      coverImage: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org1._id,
      participants: [
        { user: vol3._id, status: 'joined' },
      ],
    },
    {
      title: 'Dee Doke Waterfall Eco-Tourism Cleanup',
      description:
        'An eco-tourism cleanup event at Dee Doke Waterfall near Pyin Oo Lwin. We will remove litter from the waterfall trail, riverbanks, and picnic areas. Bring sturdy shoes and a reusable water bottle. Trash bags and protective gloves provided. Lunch will be served after the cleanup.',
      targetDate: daysFromNow(10),
      quota: 30,
      location: {
        lat: 22.012,
        lng: 96.38,
        address: 'Dee Doke Waterfall Trail, Pyin Oo Lwin District',
      },
      tags: ['cleanup', 'eco-tourism', 'waterfall', 'nature'],
      metricType: 'items',
      coverImage: 'https://images.unsplash.com/photo-1432405972618-c6b0c0d48b4c?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org3._id,
      participants: [
        { user: vol1._id, status: 'joined' },
        { user: vol3._id, status: 'joined' },
      ],
    },
    {
      title: 'UCSM Campus Green & E-Waste Recycling Workshop',
      description:
        'An e-waste collection drive and recycling awareness workshop at the University of Computer Studies Mandalay. Students and staff can drop off old batteries, cables, phones, and electronic devices. Learn proper e-waste disposal and urban mining basics. Certificates provided for participants.',
      targetDate: daysFromNow(18),
      quota: 45,
      location: {
        lat: 21.961,
        lng: 96.0935,
        address: 'UCSM Campus, 73rd Street, Mandalay',
      },
      tags: ['workshop', 'e-waste', 'recycling', 'education', 'university'],
      metricType: 'hours',
      coverImage: 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1611284775856-6863390ff54f?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1532601906990-b4d3fb778b09?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org2._id,
      participants: [
        { user: vol2._id, status: 'joined' },
      ],
    },
    {
      title: 'Taungthaman Lake Plastic Free Campaign',
      description:
        'A plastic-free campaign at Taungthaman Lake in Amarapura. We will patrol the lake shore, collect single-use plastics, and install reusable bag dispensers at market stalls. Volunteers will also conduct a plastic awareness survey among local vendors. Tote bags and water bottles provided.',
      targetDate: daysFromNow(9),
      quota: 50,
      location: {
        lat: 21.9175,
        lng: 96.0525,
        address: 'Taungthaman Lake Shore, Amarapura, Mandalay Region',
      },
      tags: ['cleanup', 'plastic', 'lake', 'campaign', 'community'],
      metricType: 'items',
      coverImage: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1621451459833-eecb8acdd703?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org3._id,
      participants: [
        { user: vol1._id, status: 'joined' },
        { user: vol2._id, status: 'joined' },
        { user: vol3._id, status: 'pending' },
      ],
    },
    {
      title: 'Mandalay Hill Forest Conservation Volunteer Day',
      description:
        'Help maintain and reforest the slopes of Mandalay Hill. Activities include removing invasive species, planting native seedlings, and clearing erosion channels. Early morning start recommended due to heat. Tools, water, and lunch provided. Dress for outdoor work.',
      targetDate: daysFromNow(22),
      quota: 25,
      location: {
        lat: 22.0038,
        lng: 96.0975,
        address: 'Mandalay Hill Base Camp, Mandalay',
      },
      tags: ['tree-planting', 'conservation', 'forest', 'restoration'],
      metricType: 'hours',
      coverImage: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=800&auto=format&fit=crop&q=80',
      approved: true,
      gallery: [
        'https://images.unsplash.com/photo-1439066615861-d1af74d74000?w=600&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600&auto=format&fit=crop&q=80',
      ],
      createdBy: org1._id,
      participants: [
        { user: vol1._id, status: 'joined' },
        { user: vol2._id, status: 'pending' },
      ],
    },
  ]);

  // ── Posts ─────────────────────────────────────────────────────────────
  const posts = await Post.insertMany([
    {
      authorId: vol1._id,
      eventId: events[0]._id,
      caption: 'ဒီနေ့ အင်းလျားကန်ဘောင်မှာ သစ်ပင်စိုက်ပျိုးရေး ပွဲလေး ပြီးစီးသွားခဲ့ပါပြီ! စေတနာ့ဝန်ထမ်း ပေါင်း ၄၀ နီးပါး ပါဝင်ခဲ့ကြပြီး ပျိုးပင် ၂၀၀ ကျော် စိုက်ပျိုးနိုင်ခဲ့ပါတယ်။ ပါဝင်ပေးကြသူများ အားလုံးကို ကျေးဇူးအထူးတင်ရှိပါတယ်။ 🌲💚',
      photosUrls: ['https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=600&auto=format&fit=crop&q=80'],
      reactions: {
        like: [vol2._id, vol3._id, org1._id],
        celebrate: [vol2._id, vol3._id],
        insightful: [],
      },
      createdAt: new Date(Date.now() - 2 * 864e5),
    },
    {
      authorId: vol2._id,
      eventId: events[1]._id,
      caption: 'ကန်တော်ကြီး ဥယျာဉ်အတွင်း ပလတ်စတစ်နှင့် အမှိုက်ရှင်းလင်းရေး အောင်မြင်စွာ ပြုလုပ်နိုင်ခဲ့ပါတယ်။ စုစုပေါင်း အမှိုက်အိတ် ၃၅ အိတ်ခွဲခြား ကောက်ယူနိုင်ခဲ့ပါသည်! ♻️🗑️',
      photosUrls: ['https://images.unsplash.com/photo-1618477388954-7852f32655ec?w=600&auto=format&fit=crop&q=80'],
      reactions: {
        like: [vol1._id, vol3._id, org2._id, org3._id],
        celebrate: [vol1._id, vol3._id, org2._id],
        insightful: [],
      },
      createdAt: new Date(Date.now() - 1 * 864e5),
    },
    {
      authorId: vol3._id,
      eventId: null,
      caption: 'အိမ်သုံး စွန့်ပစ်ပစ္စည်းတွေနဲ့ သဘာဝမြေဩဇာ ပြုလုပ်နည်း သင်တန်းလေး တက်ပြီးနောက် အိမ်မှာ ကိုယ်တိုင် စတင်စမ်းသပ်နေပါပြီ။ သဘာဝပတ်ဝန်းကျင် ထိန်းသိမ်းရေးက အိမ်ကနေပဲ စတင်ပါတယ်။ 🍃',
      photosUrls: ['https://images.unsplash.com/photo-1553522911-d4a3f2a2b32e?w=600&auto=format&fit=crop&q=80'],
      reactions: {
        like: [vol1._id, vol2._id],
        celebrate: [],
        insightful: [org3._id],
      },
      createdAt: new Date(Date.now() - 3 * 864e5),
    },
    {
      authorId: vol1._id,
      eventId: events[3]._id,
      caption: 'ဘိုးကြီးအောင်စေျး အနီးတစ်ဝိုက် လမ်းသန့်ရှင်းရေး ပွဲလေးမှာ ပါဝင်ခဲ့ပါတယ်။ မနက် ၆ နာရီကတည်းက စပြီး နေ့လယ်ထိ အမှိုက်တွေ ကောက်ယူခဲ့ပါတယ်။ အားလုံးပူးပေါင်းဆောင်ရွက်ကြတဲ့အတွက် ဝမ်းသာပါတယ်။ 🧹✨',
      photosUrls: ['https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop&q=80'],
      reactions: {
        like: [vol2._id, org2._id],
        celebrate: [vol3._id],
        insightful: [],
      },
      createdAt: new Date(Date.now() - 5 * 864e5),
    },
    {
      authorId: org2._id,
      eventId: events[4]._id,
      caption: 'အင်စိန် မြို့နယ် လူထုဥယျာဉ် စတင်ဖွင့်လှစ်ပွဲ အောင်မြင်စွာ ပြုလုပ်နိုင်ခဲ့ပါပြီ! မြေဩဇာဘူးများ တည်ဆောက်ခြင်း၊ ဟင်းသီးဟင်းရွက် စိုက်ပျိုးခြင်းတို့ကို ပူးပေါင်းဆောင်ရွက်ခဲ့ကြပါတယ်။ ရပ်ရွာသားများ အားလုံးကို ကျေးဇူးတင်ပါတယ်။ 🌱🏡',
      photosUrls: ['https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=600&auto=format&fit=crop&q=80'],
      reactions: {
        like: [vol1._id, vol2._id, vol3._id],
        celebrate: [vol1._id, vol3._id],
        insightful: [vol2._id],
      },
      createdAt: new Date(Date.now() - 7 * 864e5),
    },
    {
      authorId: vol2._id,
      eventId: events[6]._id,
      caption: 'ဒေဂွန်တက္ကသိုလ်မှာ ပလတ်စတစ်ကင်းစင်ရေး ပညာပေးသင်တန်း တက်ရောက်ခဲ့ပါတယ်။ ကျောင်းသားများနဲ့ ဆရာ/ဆရာမများ အားလုံး ပါဝင်ခဲ့ကြပြီး DIY အိတ်လုပ်နည်းကို သင်ကြားပေးခဲ့ပါတယ်။ ကလေးတွေရဲ့ စိတ်ဝင်စားမှုက အရမ်းကောင်းပါတယ်။ 📚💡',
      photosUrls: ['https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=600&auto=format&fit=crop&q=80'],
      reactions: {
        like: [vol1._id, vol3._id, org2._id],
        celebrate: [vol1._id],
        insightful: [vol3._id],
      },
      createdAt: new Date(Date.now() - 4 * 864e5),
    },
  ]);

  // ── Summary ────────────────────────────────────────────────────────────
  console.log('\n✓ Database seeded successfully');
  console.log(`  Users:  1 admin, 3 organizations, 3 volunteers`);
  console.log(`  Events: ${events.length}`);
  console.log(`  Posts:  ${posts.length}`);
  console.log('\n  Accounts:');
  console.log('    admin@greenpulse.io       / admin123');
  console.log('    forestry@greenpulse.io    / org123   (Yangon Forestry Dept)');
  console.log('    ecoalliance@greenpulse.io / org123   (Eco Alliance Myanmar)');
  console.log('    greenfuture@greenpulse.io / org123   (Green Future Foundation)');
  console.log('    volunteer@greenpulse.io   / vol123');
  console.log('    volunteer2@greenpulse.io  / vol123');
  console.log('    volunteer3@greenpulse.io  / vol123\n');

  await mongoose.disconnect();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
