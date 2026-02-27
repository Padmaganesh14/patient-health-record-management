const express = require('express');
const router = express.Router();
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

router.get('/', auth, async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'patient') {
            query.patientId = req.user.id;
        }
        const reports = await MedicalReport.find(query).populate('patientId', 'fullName email');
        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/', auth, async (req, res) => {
    try {
        const { title, description, fileUrl, fileName } = req.body;
        const report = new MedicalReport({
            patientId: req.user.id,
            title,
            description,
            fileUrl,
            fileName
        });
        await report.save();
        res.status(201).json(report);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.get('/patient/:id', auth, async (req, res) => {
    try {
        const reports = await MedicalReport.find({ patientId: req.params.id }).populate('patientId', 'fullName email');
        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;

