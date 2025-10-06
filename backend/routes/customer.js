// backend/routes/customer.js
const express = require('express');
const db = require('../config/db');

const router = express.Router();

router.post('/add', (req, res) => {
    const { name, email, phone, address } = req.body;

    if (!name || !email || !phone || !address) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    const sql = 'INSERT INTO customers (name, email, phone, address, created_at) VALUES (?, ?, ?, ?, NOW())';
    db.query(sql, [name, email, phone, address], (err, result) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Error adding customer', details: err.message });
        }
        res.status(201).json({
            message: 'Customer added successfully',
            customer: { id: result.insertId, name, email, phone, address },
        });
    });
});

router.get('/', (req, res) => {
    db.query('SELECT * FROM customers', (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Error fetching customers', details: err.message });
        }
        res.json(results);
    });
});

module.exports = router;