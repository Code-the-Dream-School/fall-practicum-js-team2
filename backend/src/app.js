const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const gameRouter = require("./routes/game.routes");
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/error-handler');

const app = express();
app.set('trust proxy', 1); //trust one proxy hop from render to report the real client IP

// Security & best‑practice middleware
app.use(helmet());
const allowedOrigins = [
  'http://localhost:5173', // Local Vite frontend
  process.env.FRONTEND_URL, 
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (Postman, curl, smoke tests)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan('dev'));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000
});
app.use(limiter);

// Routes
app.use('/api/games', gameRouter);
app.use('/api/users', userRoutes);
app.use('/api/auth', authRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('Backend API is running');
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
