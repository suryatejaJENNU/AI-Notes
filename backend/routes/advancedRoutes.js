import express from 'express';
import Note from '../models/Note.js';
import protect from '../middleware/authMiddleware.js';
import {
  summarize,
  generateTags,
  explainConcept,
  generateFlashcards,
  chatWithNote
} from '../services/aiFeatures.js';

const router = express.Router();

// AI summary
router.post('/:id/summarize', protect, async (req, res) => {
  const note = await Note.findOne({
    _id: req.params.id,
    user: req.userId
  });

  if (!note) return res.status(404).json({ error: 'Note not found' });

  const summary = await summarize(note.content);
  res.json({ summary });
});

// AI tags
router.post('/:id/tags', protect, async (req, res) => {
  const note = await Note.findOne({
    _id: req.params.id,
    user: req.userId
  });

  if (!note) return res.status(404).json({ error: 'Note not found' });

  note.tags = await generateTags(note.content);
  await note.save();

  res.json({ tags: note.tags });
});

// Flashcards
router.post('/:id/flashcards', protect, async (req, res) => {
  const note = await Note.findOne({
    _id: req.params.id,
    user: req.userId
  });

  if (!note) return res.status(404).json({ error: 'Note not found' });

  note.flashcards = await generateFlashcards(note.content);
  await note.save();

  res.json({ flashcards: note.flashcards });
});

// Chat with note
router.post('/:id/chat', protect, async (req, res) => {
  const { question } = req.body;

  const note = await Note.findOne({
    _id: req.params.id,
    user: req.userId
  });

  if (!note) return res.status(404).json({ error: 'Note not found' });

  const answer = await chatWithNote(note.content, question);

  note.aiChat.push({ question, answer });
  await note.save();

  res.json({ answer });
});

// Explain concept (can be public or protected – your choice)
router.post('/explain', async (req, res) => {
  const { topic, difficulty } = req.body;
  const explanation = await explainConcept(topic, difficulty || 'intermediate');
  res.json({ explanation });
});

// Create version
router.post('/:id/version', protect, async (req, res) => {
  const note = await Note.findOne({
    _id: req.params.id,
    user: req.userId
  });

  if (!note) return res.status(404).json({ error: 'Note not found' });

  note.versions.push({
    content: note.content,
    timestamp: new Date()
  });

  note.content = req.body.content;
  note.lastAccessed = new Date();

  await note.save();
  res.json({ note });
});

// Get versions
router.get('/:id/versions', protect, async (req, res) => {
  const note = await Note.findOne({
    _id: req.params.id,
    user: req.userId
  });

  if (!note) return res.status(404).json({ error: 'Note not found' });

  res.json({ versions: note.versions });
});

// Update learning progress
router.put('/:id/progress', protect, async (req, res) => {
  const note = await Note.findOne({
    _id: req.params.id,
    user: req.userId
  });

  if (!note) return res.status(404).json({ error: 'Note not found' });

  note.learningProgress = {
    timesReviewed: req.body.timesReviewed || note.learningProgress.timesReviewed,
    lastReviewed: new Date(),
    streakDays: req.body.streakDays || note.learningProgress.streakDays
  };

  await note.save();
  res.json({ progress: note.learningProgress });
});

export default router;
