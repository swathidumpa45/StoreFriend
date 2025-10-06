const express = require('express');
const PDFDocument = require('pdfkit');
const db = require('../config/db');

const router = express.Router();

function getQueryByType(type) {
    switch (type) {
        case 'week':
            return `SELECT WEEK(created_at) AS week, COUNT(*) AS count FROM customers WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH) GROUP BY week`;
        case 'month':
            return `SELECT MONTH(created_at) AS month, COUNT(*) AS count FROM customers WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 YEAR) GROUP BY month`;
        case 'year':
            return `SELECT YEAR(created_at) AS year, COUNT(*) AS count FROM customers GROUP BY year`;
        default:
            return `SELECT * FROM customers`;
    }
}


router.get('/download', (req, res) => {
    const type = req.query.type || 'all'; 
    const query = getQueryByType(type);

    db.query(query, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error fetching customers');
        }

        const doc = new PDFDocument();
        let filename = `CustomerReport_${type}.pdf`;

        res.setHeader('Content-disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-type', 'application/pdf');

        doc.pipe(res);
        doc.fontSize(20).text(`Customer ${type.charAt(0).toUpperCase() + type.slice(1)} Report`, { align: 'center' });
        doc.moveDown();

        if (result.length === 0) {
            doc.text('No data available.');
        } else {
            result.forEach(row => {
                if (type === 'week') {
                    doc.text(`Week ${row.week}: ${row.count} customers`);
                } else if (type === 'month') {
                    doc.text(`Month ${row.month}: ${row.count} customers`);
                } else if (type === 'year') {
                    doc.text(`Year ${row.year}: ${row.count} customers`);
                } else {
                    doc.text(`${row.name} - ${row.email}`);
                }
            });
        }

        doc.end();
    });
});

module.exports = router;
