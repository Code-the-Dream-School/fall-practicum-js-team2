const Joi = require("joi");

const createGameSchema = Joi.object({
  lobbyName: Joi.string().trim().min(3).max(50).required(),
  drawingPrompt: Joi.string().trim().min(2).max(100).optional(),
  difficulty: Joi.string().uppercase().valid("EASY", "MEDIUM", "HARD").default("EASY"),
  privacy: Joi.string().uppercase().valid("PUBLIC", "PRIVATE", "SOLO").required(),
  gameDuration: Joi.number().integer().valid(24,48,72).default(24),
  voteDuration: Joi.number().integer().valid(6,12,24).default(6),
  playerLimit: Joi.number().integer().min(1).max(5).required()
});

const joinGameSchema = Joi.object({
  gameId: Joi.number().integer().min(1).required(),
  joinCode: Joi.string().trim().uppercase().optional(),
}); 

const setReadySchema = Joi.object({
  ready: Joi.boolean().required(),
});

const castVoteSchema = Joi.object({
  targetParticipantId: Joi.number().integer().min(1).required(),
});

const submitDrawingSchema = Joi.array().items(
  Joi.object({
    lat: Joi.number().min(-90).max(90).required(),
    lng: Joi.number().min(-180).max(180).required(),
    timestamp: Joi.date()
  })
).min(2).required(); 

const updateGameSchema = Joi.object({
  lobbyName: Joi.string().min(1).max(100),
  status: Joi.string().valid('ACTIVE', 'COMPLETED', "CANCELLED"),
  endDate: Joi.date().iso(),
  voteEndDate: Joi.date().iso(),
  pictionaryWord: Joi.string().min(1).max(100),
  maxParticipants: Joi.number().integer().min(1).max(5),
}).min(1);

const validateCreateGame = (req, res, next) => {
    const { error, value } = createGameSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });
    req.body = value; 
    next();
};

const validateJoinGame = (req, res, next) => {
    const { error, value } = joinGameSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });
    req.body = value;
    next();
};

const validateSetReady = (req, res, next) => {
    const { error, value } = setReadySchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });
    req.body = value;
    next();
};
const validateCastVote = (req, res, next) => {
  const { error, value } = castVoteSchema.validate(req.body);
  if (error) return res.status(400).json({
    success: false, message: error.message 
  });
  req.body = value;
  next();
};

const validateSubmitDrawing = (req, res, next) => {
    const isArrayBody = Array.isArray(req.body);
    const dataToValidate = isArrayBody ? req.body : req.body.coordinates;
    const {error, value} = submitDrawingSchema.validate(dataToValidate);
    if (error) 
      return res.status(400).json({success: false, message: error.message});

    const rawDistance = isArrayBody ? 0 : Number(req.body.distance ?? 0);
    const distance = Number.isFinite(rawDistance) && rawDistance >= 0 ? rawDistance : 0;
    const promptName = !isArrayBody && typeof req.body.promptName === "string" ? req.body.promptName.trim().slice(0,50)
    : undefined;
    req.body = {
      coordinates: value,
      distance,
      promptName,
    };
    next();
};

const validateUpdate = (req, res, next) => {
  const { error, value } = updateGameSchema.validate(req.body);
  if (error) return res.status(400).json({
    success: false, message: error.message 
  });
  req.body = value;
  next();
}

module.exports = {
  validateCreateGame,
  validateJoinGame,
  validateSetReady,
  validateSubmitDrawing,
  validateCastVote,
  validateUpdate,
}