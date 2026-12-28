import express from 'express';
import auth from '../middleware/auth.js';
import Debate from '../models/Debate.js';
import User from '../models/User.js';
import { judgeDebate } from '../services/judge.js';

const router = express.Router();

// Get all debates for the authenticated user
router.get('/history', auth, async (req, res) => {
  try {
    const debates = await Debate.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(debates);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Submit a new debate for judging
router.post('/judge', auth, async (req, res) => {
  try {
    const { sideA, sideB ,topic } = req.body;

    if (!sideA || !sideB) {
      return res.status(400).json({ message: 'Both side A and side B arguments are required' });
    }
    console.log("Received debate for topic:",topic);
    console.log("Side A arguments:",sideA);
    console.log("Side B arguments:",sideB); 

    let result;
    try {
      result = await judgeDebate(topic, sideA, sideB);
    } catch (err) {
      console.error('Error calling model API:', err.message);
      return res.status(500).json({ message: 'Error evaluating arguments' });
    }
    const { scoreA, scoreB, winner, feedback } = result;

    // Create and save the new debate
    const debate = new Debate({
      user: req.user.id,
      topic,
      sideA,
      sideB,
      scoreA,
      scoreB,
      winner,
      feedback
    });

    await debate.save();

    // Return the complete debate data
    res.status(201).json({
      message: 'Debate judged successfully',
      debate: {
        id: debate._id,
        topic,
        sideA,
        sideB,
        scoreA,
        scoreB,
        winner,
        feedback,
        createdAt: debate.createdAt
      }
    });
  } catch (err) {
    console.error('Server error:', err.message);
    res.status(500).json({ message: 'Server error while processing debate' });
  }
});

// Get a specific debate by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const debate = await Debate.findById(req.params.id);
    if (!debate) {
      return res.status(404).json({ msg: 'Debate not found' });
    }

    // Check if the debate belongs to the authenticated user
    if (debate.user.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    res.json(debate);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Debate not found' });
    }
    res.status(500).send('Server Error');
  }
});

// Delete a debate
router.delete('/:id', auth, async (req, res) => {
  try {
    const debate = await Debate.findById(req.params.id);
    
    if (!debate) {
      return res.status(404).json({ message: 'Debate not found' });
    }

    // Check if user owns the debate
    if (debate.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized to delete this debate' });
    }

    await debate.deleteOne();
    res.json({ message: 'Debate deleted successfully' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Debate not found' });
    }
    res.status(500).json({ message: 'Server Error' });
  }
});

export default router;