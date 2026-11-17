require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const express = require('express');
const app = express();
app.use(express.json());
const mongoose = require('mongoose');
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Atlas connected");
    })
    .catch((error) => {
        console.log("MongoDB error:", error.message);
    });
app.use(express.static('public'));

app.get('/', (req, res) => {
  res.send('Stock SaaS server is running!');
});

app.get('/api/quote/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const url = `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${process.env.FINNHUB_KEY}`;
    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch data from the API.' });
  }
});
app.post('/api/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ error: 'This email is already registered.' });
    }
    const hashed = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashed });
    res.json({ message: 'Account created!' });
  } catch (err) {
    res.status(500).json({ error: 'Signup failed.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ error: 'Incorrect email or password.' });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, name: user.name, plan: user.plan });
  } catch (err) {
    res.status(500).json({ error: 'Login failed.' });
  }
});
const PLAN_LIMITS = { free: 3, pro: Infinity };

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Please login first.' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Session expired. Please login again.' });
  }
}

app.get('/api/watchlist', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const limit = PLAN_LIMITS[user.plan];
    res.json({
      watchlist: user.watchlist,
      plan: user.plan,
      limit: limit === Infinity ? null : limit
    });
  } catch (err) {
    res.status(500).json({ error: 'Could not load watchlist.' });
  }
});

app.post('/api/watchlist', auth, async (req, res) => {
  try {
    const symbol = (req.body.symbol || '').trim().toUpperCase();
    if (!/^[A-Z.\-]{1,10}$/.test(symbol)) {
      return res.status(400).json({ error: 'Invalid stock symbol.' });
    }
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.watchlist.includes(symbol)) {
      return res.status(400).json({ error: symbol + ' is already in your watchlist.' });
    }
    if (user.watchlist.length >= PLAN_LIMITS[user.plan]) {
      return res.status(403).json({
        error: 'Free plan limit reached (' + PLAN_LIMITS[user.plan] + ' stocks). Upgrade to Pro for unlimited stocks.'
      });
    }
    user.watchlist.push(symbol);
    await user.save();
    res.json({ watchlist: user.watchlist });
  } catch (err) {
    res.status(500).json({ error: 'Could not add stock.' });
  }
});

app.delete('/api/watchlist/:symbol', auth, async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    user.watchlist = user.watchlist.filter((s) => s !== symbol);
    await user.save();
    res.json({ watchlist: user.watchlist });
  } catch (err) {
    res.status(500).json({ error: 'Could not remove stock.' });
  }
});
app.post('/api/plan', auth, async (req, res) => {
  try {
    const plan = req.body.plan;
    if (!['free', 'pro'].includes(plan)) {
      return res.status(400).json({ error: 'Invalid plan.' });
    }
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    user.plan = plan;
    if (plan === 'free') {
      user.watchlist = user.watchlist.slice(0, PLAN_LIMITS.free);
    }
    await user.save();
    res.json({ plan: user.plan });
  } catch (err) {
    res.status(500).json({ error: 'Could not change plan.' });
  }
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Server: http://localhost:' + PORT);
});