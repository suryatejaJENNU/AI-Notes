import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';

import authRoutes from './routes/authRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
// import aiRoutes from './routes/aiRoutes.js';

dotenv.config();

const app = express();

// Enable CORS
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE','PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend is working!' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
// app.use('/api/ai', aiRoutes);

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => {
    console.log('❌ MongoDB connection failed:', err.message);
    console.log('🔄 Trying local MongoDB fallback...');
    mongoose.connect('mongodb://localhost:27017/ai-notes')
      .then(() => console.log('✅ Local MongoDB connected'))
      .catch(() => {
        console.log('❌ Local MongoDB also failed');
      });
  });

app.listen(5000, () => {
  console.log('🚀 Server running on port 5000');
});
