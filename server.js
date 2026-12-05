require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
const cors = require('cors');

const app = express();

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;
const ADMIN_KEY = process.env.ADMIN_KEY;


if (!MONGODB_URI) {
  console.error('Missing MONGODB_URI in environment. See README.md');
  process.exit(1);
}
app.use(cors({
  origin: 'https://birthday-surprise.oneplansurprises.workers.dev/',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'x-admin-key']
}));

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* ---------- Database model ---------- */
const guestSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  // filled in after signup, on the questionnaire step
  fullName: { type: String, trim: true, default: '' },
  dob: { type: String, default: '' },          // stored as YYYY-MM-DD string from <input type="date">
  address: { type: String, trim: true, default: '' },
  wishes: { type: String, trim: true, default: '' },
  detailsSubmittedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});
const Guest = mongoose.model('Guest', guestSchema);

/* ---------- Step 1: create (or log back into) the surprise account ---------- */
app.post('/api/signup', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await Guest.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (existing) {
      // acts as a login for a returning guest
      const ok = await bcrypt.compare(password, existing.passwordHash);
      if (!ok) return res.status(401).json({ error: 'Incorrect password for this email.' });
      return res.json({ message: 'Welcome back!', id: existing._id, hasDetails: !!existing.detailsSubmittedAt });
    }

    //const passwordHash = await bcrypt.hash(password, 10);
    //const guest = await Guest.create({ email: email.trim().toLowerCase(), passwordHash });
    const guest = await Guest.create({email: email,passwordHash: password});
    res.status(201).json({ message: 'Account created!', id: guest._id, hasDetails: false });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'That email is already registered.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

/* ---------- Step 2: the questionnaire (DOB, address, wishes) ---------- */
app.post('/api/details/:id', async (req, res) => {
  try {
    const { fullName, dob, address, wishes } = req.body;
    if (!fullName || !dob || !address) {
      return res.status(400).json({ error: 'Name, date of birth and address are required.' });
    }
    const guest = await Guest.findByIdAndUpdate(
      req.params.id,
      { fullName, dob, address, wishes: wishes || '', detailsSubmittedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!guest) return res.status(404).json({ error: 'We could not find your account. Please sign in again.' });
    res.json({ message: 'Got it! Your surprise is on its way.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

/* ---------- Admin: view everyone who filled in the form ---------- */
function adminOnly(req, res, next) {
  if (!ADMIN_KEY || req.get('x-admin-key') !== ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}
app.get('/api/admin/guests', adminOnly, async (req, res) => {
  const list = await Guest.find().sort({ createdAt: -1 });
  res.json(list);
});

app.get('/health', (req, res) => res.send('ok'));

app.use((err, req, res, next) => {
  res.status(400).json({ error: err.message || 'Request failed' });
});

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
