import pool from '../db/connection.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../middleware/auth.js';
import { isValidEmail, isValidNewPassword, normalizeEmail } from '../auth/passwordPolicy.js';

export const login = async (req, res) => {
  try {
    const { email: submittedEmail, password } = req.body || {};
    const email = normalizeEmail(submittedEmail);
    if (!email || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [users] = await pool.query(
      'SELECT id, name, email, role, password_hash FROM users WHERE email = ?',
      [email]
    );
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
};

export const getMe = async (req, res) => {
  try {
    const [users] = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(users[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      name: submittedName,
      email: submittedEmail,
      current_password: currentPassword,
      new_password: newPassword
    } = req.body || {};
    const name = typeof submittedName === 'string' ? submittedName.trim() : '';
    const email = normalizeEmail(submittedEmail);

    if (!name || name.length > 255 || !isValidEmail(email)) {
      return res.status(400).json({ error: 'A valid name and email address are required.' });
    }
    if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
      return res.status(400).json({ error: 'Enter your current password to confirm profile changes.' });
    }
    if (newPassword !== undefined && !isValidNewPassword(newPassword)) {
      return res.status(400).json({
        error: 'New password must be at least 12 characters and no more than 72 UTF-8 bytes.'
      });
    }

    const [users] = await pool.query(
      'SELECT id, name, email, role, password_hash FROM users WHERE id = ?',
      [userId]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const currentUser = users[0];
    if (!await bcrypt.compare(currentPassword, currentUser.password_hash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email is already in use by another user.' });
    }

    if (newPassword !== undefined) {
      const passwordHash = await bcrypt.hash(newPassword, 12);
      await pool.query(
        'UPDATE users SET name = ?, email = ?, password_hash = ? WHERE id = ?',
        [name, email, passwordHash, userId]
      );
    } else {
      await pool.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, userId]);
    }

    const [updatedUsers] = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = ?',
      [userId]
    );
    const updatedUser = updatedUsers[0];
    const token = jwt.sign(
      { id: updatedUser.id, name: updatedUser.name, email: updatedUser.email, role: updatedUser.role },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Profile updated successfully',
      token,
      user: updatedUser
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Email is already in use by another user.' });
    }
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
};
