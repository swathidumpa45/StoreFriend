const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../config/db');

const router = express.Router();


router.post('/register', async (req, res) => {
    const { email, password } = req.body;
    const sqlCheck = 'SELECT * FROM users WHERE email = ?';

    db.query(sqlCheck, [email], async (err, results) => {
        if (err) return res.status(500).send('Database error');
        if (results.length > 0) return res.status(400).send('User already exists');

        try {
            const hashedPassword = await bcrypt.hash(password, 10);
            const sqlInsert = 'INSERT INTO users (email, password) VALUES (?, ?)';
            db.query(sqlInsert, [email, hashedPassword], (err, result) => {
                if (err) return res.status(500).send('Error registering user');
                res.status(201).json({ message: 'Registration successful' });
            });
        } catch (err) {
            res.status(500).send('Error hashing password');
        }
    });
});


router.post('/login', (req, res) => {
    const { email, password } = req.body;
    const sql = 'SELECT * FROM users WHERE email = ?';

    db.query(sql, [email], (err, results) => {
        if (err) return res.status(500).send('Database error');
        if (results.length === 0) return res.status(400).send('User not found');

        const user = results[0];

        bcrypt.compare(password, user.password, (err, match) => {
            if (err) return res.status(500).send('Error comparing passwords');

            if (match) {
                res.status(200).json({ message: 'Login successful', user: { id: user.id, email: user.email } });
            } else {
                res.status(400).send('Invalid credentials');
            }
        });
    });
});

module.exports = router;