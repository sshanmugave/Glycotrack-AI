// ============================================
// GlycoTrack AI - Auth Controller
// Handles registration, login, profile
// ============================================

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../data/mockData');
const { JWT_SECRET } = require('../middleware/auth');

// Register a new user
exports.register = async (req, res) => {
  try {
    const { name, email, password, diabetesType, targetMin, targetMax, role, specialization, hospitalName } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    // Check if user already exists
    const existing = db.users.find((u) => u.email === email);
    if (existing) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    // Hash password and create user
    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role === 'doctor' ? 'doctor' : 'patient';

    const newUser = {
      id: uuidv4(),
      name,
      email,
      password: hashedPassword,
      diabetesType: userRole === 'patient' ? (diabetesType || 'Type 2') : null,
      targetMin: targetMin || 70,
      targetMax: targetMax || 180,
      role: userRole,
      language: 'en',
      notificationsEnabled: true,
    };

    // Add doctor-specific fields
    if (userRole === 'doctor') {
      newUser.specialization = specialization || 'General Medicine';
      newUser.hospitalName = hospitalName || '';
      newUser.doctorUniqueId = db.getNextDoctorId();
    }

    db.users.push(newUser);

    // Generate JWT
    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...userWithoutPassword } = newUser;
    res.status(201).json({ token, user: userWithoutPassword });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed.' });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.users.find((u) => u.email === email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...userWithoutPassword } = user;
    res.json({ token, user: userWithoutPassword });
  } catch (err) {
    res.status(500).json({ error: 'Login failed.' });
  }
};

// Get current user profile
exports.getProfile = (req, res) => {
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const { password, ...userWithoutPassword } = user;
  res.json(userWithoutPassword);
};

// Update user settings
exports.updateSettings = (req, res) => {
  const userIndex = db.users.findIndex((u) => u.id === req.user.id);
  if (userIndex === -1) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const { targetMin, targetMax, language, notificationsEnabled } = req.body;

  if (targetMin !== undefined) db.users[userIndex].targetMin = targetMin;
  if (targetMax !== undefined) db.users[userIndex].targetMax = targetMax;
  if (language !== undefined) db.users[userIndex].language = language;
  if (notificationsEnabled !== undefined) db.users[userIndex].notificationsEnabled = notificationsEnabled;

  const { password, ...userWithoutPassword } = db.users[userIndex];
  res.json(userWithoutPassword);
};
