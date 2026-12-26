const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function createToken(user) {
  return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  return { id: user._id, username: user.username, email: user.email };
}

exports.register = async (req, res) => {
  const { username, email, password } = req.body || {};
  if (!username?.trim() || !/^.+@.+\..+$/.test(email || '') || (password || '').length < 8) {
    return res.status(400).json({ message: 'Provide a username, valid email, and password of at least 8 characters' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  if (await User.findOne({ email: normalizedEmail })) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const user = await User.create({
    username: username.trim(),
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, 12),
  });
  res.status(201).json({ token: createToken(user), user: publicUser(user) });
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase().trim() }).select('+passwordHash');
  if (!user || !await bcrypt.compare(password || '', user.passwordHash)) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  res.json({ token: createToken(user), user: publicUser(user) });
};

exports.me = (req, res) => {
  res.json(publicUser(req.user));
};
