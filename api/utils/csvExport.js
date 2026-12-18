// backend/utils/csvExport.js
const { Parser } = require('json2csv');

/**
 * Send JSON data as a downloadable CSV file
 * @param {Object} res - Express response object
 * @param {Array} data - Array of objects to convert to CSV
 * @param {string} filename - Name of the file (without extension)
 * @param {Array} fields - Optional array of field names to include
 */
function exportCSV(res, data, filename, fields = null) {
    try {
        if (!data || data.length === 0) {
            return res.status(404).json({ success: false, message: 'No data to export.' });
        }

        const parser = new Parser({ fields });
        const csv = parser.parse(data);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}.csv`);
        res.status(200).send(csv);
    } catch (error) {
        console.error('CSV export error:', error);
        res.status(500).json({ success: false, message: 'Failed to export CSV.' });
    }
}

module.exports = { exportCSV };