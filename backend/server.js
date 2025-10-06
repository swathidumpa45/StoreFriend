// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const customerRoutes = require('./routes/customer');

const app = express();
app.use(cors());
app.use(express.json());

const connection = mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'swathi458',
    database: process.env.DB_NAME || 'customer_management',
    port: process.env.DB_PORT || 3306,
});

connection.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err.stack);
        return;
    }
    console.log('Connected to MySQL database!');
});

app.use('/api/customer', customerRoutes);

app.get('/api/test', (req, res) => {
    res.json({ message: 'Backend server is running!' });
});

app.get('/api', (req, res) => {
    res.json({ message: 'API root endpoint' });
});

app.post('/api/auth/register', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const query = 'INSERT INTO users (email, password) VALUES (?, ?)';
        connection.query(query, [email, hashedPassword], (err, results) => {
            if (err) {
                console.error('Database error:', err.message);
                return res.status(500).json({ message: 'Database error' });
            }
            res.json({ user: { email }, message: 'Registration successful' });
        });
    } catch (err) {
        console.error('Hashing error:', err);
        res.status(500).json({ message: 'Error registering user' });
    }
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    const query = 'SELECT * FROM users WHERE email = ?';
    connection.query(query, [email], async (err, results) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ message: 'Database error' });
        }
        if (results.length === 0) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const user = results[0];
        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }
        res.json({ user: { email: user.email }, message: 'Login successful' });
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Node.js server running on port ${PORT}`);
}).on('error', (err) => {
    console.error('Server error:', err.message);
});