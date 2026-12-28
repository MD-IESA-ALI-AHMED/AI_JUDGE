import express from 'express'
import rateLimit from 'express-rate-limit'
import * as authController from '../controllers/authController.js'
import auth from '../middleware/auth.js'

const router = express.Router()

// Slows down password guessing
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Try again in a few minutes.' }
})

// Public routes
router.post('/register', limiter, authController.register)
router.post('/login', limiter, authController.login)

// Protected routes
router.get('/me', auth, authController.getCurrentUser)

export default router