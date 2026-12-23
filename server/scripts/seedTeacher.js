const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDatabase = require('../src/config/db');
const User = require('../src/models/User');

async function seedTeacher() {
  const { TEACHER_NAME, TEACHER_EMAIL, TEACHER_PASSWORD } = process.env;
  if (!TEACHER_NAME || !TEACHER_EMAIL || !TEACHER_PASSWORD) {
    throw new Error('TEACHER_NAME, TEACHER_EMAIL, and TEACHER_PASSWORD must be configured');
  }

  const name = TEACHER_NAME.trim();
  const email = TEACHER_EMAIL.trim().toLowerCase();
  if (name.length < 2 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || TEACHER_PASSWORD.length < 8 || TEACHER_PASSWORD.length > 128
    || Buffer.byteLength(TEACHER_PASSWORD, 'utf8') > 72) {
    throw new Error('Teacher name, email, or password does not meet validation requirements');
  }

  await connectDatabase();
  const existingUser = await User.findOne({ email }).select('role');
  if (existingUser) {
    if (existingUser.role !== 'teacher') {
      throw new Error('Configured teacher email is already used by a non-teacher account');
    }
    console.log('Teacher account already exists; no changes made.');
    return;
  }

  const passwordHash = await bcrypt.hash(TEACHER_PASSWORD, 12);
  await User.create({ name, email, passwordHash, role: 'teacher' });
  console.log('Teacher account created.');
}

seedTeacher()
  .catch((error) => {
    console.error(`Teacher seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
