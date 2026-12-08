const express = require("express");
const router = express.Router();
const { requireAuth, optionalAuth } = require("../middleware/auth.middleware");

const { 
    create, 
    join,
    submitDrawing,
    savePrivateDrawing,
    getOpenGames,
    getPrivateGames,
    getGameStatus,
    getParticipatingGames,
    getDrawings,
    getVotes,
    castVote,
    getScore,
    getGameByJoinCode,
    setReady,
    start,
    leave,
    cancel,
    update,
} = require("../controllers/game.controller");

const { 
    validateCreateGame,
    validateJoinGame,
    validateSetReady,
    validateSubmitDrawing, 
    validateCastVote,
    validateUpdate,
} = require('../middleware/validation/gameValidation');

router.post("/create", requireAuth, validateCreateGame, create);
router.post("/join", requireAuth, validateJoinGame, join);
router.post("/private-activity", requireAuth, validateSubmitDrawing, savePrivateDrawing);
router.post("/:id/submit", requireAuth, validateSubmitDrawing, submitDrawing);
router.post("/:id/vote", requireAuth, validateCastVote, castVote);
router.post("/:id/start", requireAuth, start);
router.post("/:id/leave", requireAuth, leave);
router.post("/:id/cancel", requireAuth, cancel);
router.patch("/:id/ready", requireAuth, validateSetReady, setReady);
router.get("/participating", requireAuth, getParticipatingGames);
router.patch("/:id", requireAuth, validateUpdate, update);
router.get("/:id/drawings", requireAuth, getDrawings);
router.get("/:id/votes", requireAuth, getVotes);
router.get("/code/:joinCode", requireAuth, getGameByJoinCode);
router.get("/:id/score", requireAuth, getScore);
router.get("/private", requireAuth, getPrivateGames);
router.get("/:id/lobby", optionalAuth, getGameStatus);
router.get("/", requireAuth, getOpenGames);
router.get("/:id", optionalAuth, getGameStatus);

module.exports = router;