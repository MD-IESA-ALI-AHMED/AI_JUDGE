import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  topic: { type: String, required: true },
  numPoints: { type: Number, required: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hostName: { type: String, required: true },
  guest: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  guestName: { type: String, default: null },
  argumentsA: { type: [String], default: [] },
  argumentsB: { type: [String], default: [] },
  status: { type: String, enum: ['waiting', 'writing', 'judging', 'failed', 'done'], default: 'waiting' },
  judgingStartedAt: Date,
  hostDebate: { type: mongoose.Schema.Types.ObjectId, ref: 'Debate' },
  guestDebate: { type: mongoose.Schema.Types.ObjectId, ref: 'Debate' },
  // Rooms are removed after a day; the saved debates stay.
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 }
});

export default mongoose.model('Room', roomSchema);
