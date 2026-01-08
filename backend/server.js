<<<<<<< HEAD:backend/src/server.js
import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import bookingRoutes from './routes/bookings.js';
import userRoutes from './routes/users.js';
import { errorHandler } from './middleware/errorHandler.js';
=======
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const authRoutes = require('./src/routes/auth');
const bookingRoutes = require('./src/routes/bookings');
const userRoutes = require('./src/routes/users');
const { errorHandler } = require('./src/middleware/errorHandler');
>>>>>>> 6a776fe992dd720e2068d953598c466b6def9fbf:backend/server.js

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Database connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/emr-connect';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => {
    console.error('\n❌ MongoDB connection error:', err.message);
    console.error('\n📋 To fix this:');
    console.error('1. Start MongoDB locally:');
    console.error('   - macOS: brew services start mongodb-community');
    console.error('   - Linux: sudo systemctl start mongod');
    console.error('   - Windows: net start MongoDB');
    console.error('\n2. Or use MongoDB Atlas (cloud):');
    console.error('   - Create a free cluster at https://www.mongodb.com/cloud/atlas');
    console.error('   - Add connection string to .env: MONGODB_URI=mongodb+srv://...');
    console.error('\n3. Or continue without MongoDB (for testing Firebase-only features)');
    console.error('   The server will start but database operations will fail.\n');
    
    // Optionally exit or continue based on your needs
    // Uncomment the next line if you want the server to exit when MongoDB is unavailable
    // process.exit(1);
  });

// Socket.io connection
io.on('connection', (socket) => {
  console.log('New client connected');
  
  socket.on('join_room', (room) => {
    socket.join(room);
    console.log(`User joined room: ${room}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

// Make io accessible to routes
app.set('io', io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/users', userRoutes);

// Error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ Error: Port ${PORT} is already in use.`);
    console.error(`\nTo fix this, you can:`);
    console.error(`1. Kill the process using port ${PORT}:`);
    console.error(`   lsof -ti:${PORT} | xargs kill -9`);
    console.error(`\n2. Or use a different port by setting PORT environment variable:`);
    console.error(`   PORT=5001 npm run dev\n`);
    process.exit(1);
  } else {
    console.error('Server error:', err);
    process.exit(1);
  }
});

export { app, server };
