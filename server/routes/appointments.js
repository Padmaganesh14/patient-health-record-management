const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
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

router.get('/', auth, async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'patient') {
            query.patientId = req.user.id;
        }
        const appointments = await Appointment.find(query)
            .populate('patientId', 'fullName email')
            .populate('doctorId', 'fullName email');
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/', auth, async (req, res) => {
    try {
        const { appointmentDate, reason, notes } = req.body;
        const appointment = new Appointment({
            patientId: req.user.id,
            appointmentDate,
            reason,
            notes
        });
        await appointment.save();
        res.status(201).json(appointment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.patch('/:id', auth, async (req, res) => {
    try {
        const updates = req.body;
        if (req.user.role === 'doctor') {
            updates.doctorId = req.user.id;
        }
        const appointment = await Appointment.findByIdAndUpdate(req.params.id, updates, { new: true });
        res.json(appointment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.get('/patient/:id', auth, async (req, res) => {
    try {
        const appointments = await Appointment.find({ patientId: req.params.id })
            .populate('patientId', 'fullName email')
            .populate('doctorId', 'fullName email');
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;

