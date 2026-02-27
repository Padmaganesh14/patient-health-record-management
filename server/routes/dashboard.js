const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const MedicalReport = require('../models/MedicalReport');
const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Unauthorized' });
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (err) {
        res.status(401).json({ message: 'Token invalid' });
    }
};

router.get('/stats', auth, async (req, res) => {
    try {
        const [patientCount, appointmentCount, reportCount] = await Promise.all([
            User.countDocuments({ role: 'patient' }),
            Appointment.countDocuments({}),
            MedicalReport.countDocuments({})
        ]);
        res.json({
            patients: patientCount,
            appointments: appointmentCount,
            reports: reportCount
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
