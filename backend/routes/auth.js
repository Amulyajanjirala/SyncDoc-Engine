const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

function token(user) { return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' }); }

router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !/^.+@.+\..+$/.test(email || '') || (password || '').length < 8)
    return res.status(400).json({ message: 'Provide a username, valid email, and password of at least 8 characters' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
  const user = await User.create({ username, email, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json({ token: token(user), user: { id: user._id, username: user.username, email: user.email } });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+passwordHash');
  if (!user || !await bcrypt.compare(password || '', user.passwordHash)) return res.status(401).json({ message: 'Invalid email or password' });
  res.json({ token: token(user), user: { id: user._id, username: user.username, email: user.email } });
});

router.get('/me', auth, (req, res) => res.json({ id: req.user._id, username: req.user.username, email: req.user.email }));

module.exports = router;
