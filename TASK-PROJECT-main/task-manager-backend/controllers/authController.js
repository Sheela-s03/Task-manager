// controllers/authController.js

// const { PrismaClient } = require('@prisma/client');
// const bcrypt = require('bcryptjs');
// const jwt = require('jsonwebtoken');
// const prisma = new PrismaClient();

// exports.register = async (req, res) => {
//   const { name, email, password } = req.body;
//   try {
//     const hashedPassword = await bcrypt.hash(password, 10);
//     const user = await prisma.user.create({
//       data: { name, email, password: hashedPassword },
//     });
//     res.status(201).json({ message: 'User created successfully', userId: user.id });
//   } catch (error) {
//     console.log("REGISTER ERROR:", error);
//     res.status(400).json({ error: 'User with this email already exists.' });
//   }
// };

// exports.login = async (req, res) => {
//   const { email, password } = req.body;
//   try {
//     const user = await prisma.user.findUnique({ where: { email } });
//     if (!user) {
//       return res.status(404).json({ error: 'Invalid credentials.' });
//     }

//     const isMatch = await bcrypt.compare(password, user.password);
//     if (!isMatch) {
//       return res.status(401).json({ error: 'Invalid credentials.' });
//     }

//     const token = jwt.sign(
//       { userId: user.id, role: user.role },
//       process.env.JWT_SECRET,
//       { expiresIn: '24h' }
//     );
//     res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
//   } catch (error) {
//     res.status(500).json({ error: 'An unexpected error occurred.' });
//   }
// };

// exports.getMe = async (req, res) => {
//     const userId = req.user.userId;
//     try {
//         const user = await prisma.user.findUnique({
//             where: { id: userId },
//             select: { id: true, email: true, name: true, githubId: true }
//         });
//         res.json(user);
//     } catch (error) {
//         res.status(500).json({ error: "Failed to fetch user data." });
//     }
// };

// controllers/authController.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator'); // <-- Added this
const prisma = new PrismaClient();

exports.register = async (req, res) => {
  // 1. Check if the express-validators from auth.js failed
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });
    res.status(201).json({ message: 'User created successfully', userId: user.id });
  } catch (error) {
    // Now we can actually see the Prisma error in your terminal!
    console.error("🚨 REGISTER ERROR:", error);
    res.status(400).json({ error: 'User with this email already exists or database disconnected.' });
  }
};

exports.login = async (req, res) => {
  // 1. Check if the express-validators from auth.js failed
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    
    // Changed to 401 Unauthorized (Standard practice for bad logins)
    if (!user) {
      console.log("❌ REASON: Email not found in database.");
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log("❌ REASON: Password did not match the hash.");
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    console.log("✅ SUCCESS: User authenticated!");
    const token = jwt.sign(
      { userId: user.id, role: user.role || 'MEMBER' }, // Added fallback for role
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    // Print the exact error so we aren't guessing anymore!
    console.error("🚨 LOGIN ERROR:", error);
    res.status(500).json({ error: 'An unexpected server error occurred. Check the backend terminal.' });
  }
};

exports.getMe = async (req, res) => {
    const userId = req.user.userId;
    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, name: true, githubId: true } // Removed role if it's not in your schema
        });
        res.json(user);
    } catch (error) {
        console.error("🚨 GET ME ERROR:", error);
        res.status(500).json({ error: "Failed to fetch user data." });
    }
};