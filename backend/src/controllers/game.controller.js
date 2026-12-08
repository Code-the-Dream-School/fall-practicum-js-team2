const crypto = require('crypto');
const prisma = require("../config/prisma");
const { syncGameStatus } = require('../utils/gameStatusSync');
const { PICTIONARY_WORDS } = require("../utils/pictionaryWords");

async function create(req, res, next) {
    try {
        const { 
            lobbyName, 
            drawingPrompt, 
            difficulty,
            privacy, 
            gameDuration, 
            voteDuration, 
            playerLimit 
        } = req.body;

        const creatorId = req.userId;

        const startDate = new Date();
        //convert hours to milliseconds (hours * 60 * 60 * 1000)
        const endDate = new Date(startDate.getTime() + gameDuration * 60 * 60 * 1000);
        const voteEndDate = new Date(endDate.getTime() + voteDuration * 60 * 60 * 1000);

        let joinCode = null;
        if (privacy === "PRIVATE") {
            joinCode = crypto.randomBytes(3).toString('hex').toUpperCase();
        }

        const finalPlayerLimit = privacy === "SOLO" ? 1 : playerLimit;

        const wordPool = PICTIONARY_WORDS[difficulty] || PICTIONARY_WORDS.EASY;
        const randomPrompt = wordPool[Math.floor(Math.random() * wordPool.length)];
        const finalPrompt = drawingPrompt || randomPrompt;
        
        const newGame = await prisma.game.create({
            data: {
                lobbyName,
                startDate,
                endDate,
                voteEndDate,
                privacy,
                joinCode,
                pictionaryWord: finalPrompt,
                maxParticipants: finalPlayerLimit,
                status: "ACTIVE",
                hostId: creatorId,
                participants: {
                    create: {
                        userId: Number(creatorId)
                    },
                },
            },
            include: {
                participants: true,
            },
        });

        return res.status(201).json({
            success: true, 
            message: 'Game lobby created successfully',
            data: newGame,
        });

    } catch (error) {
        next(error);
    }
}

//Weekly public lobby, dev created
async function createWeekly(req, res, next) {
    try {
        const { 
            lobbyName, 
            drawingPrompt, 
            difficulty, 
            playerLimit 
        } = req.body;
        
        const startDate = new Date();
        //end date is 6 days
        const endDate = new Date(startDate.getTime() + 6 * 24 * 60 * 60 * 1000);
        const voteEndDate = new Date(endDate.getTime() + 24 * 60 * 60 * 1000);

        const wordPool = PICTIONARY_WORDS[difficulty] || PICTIONARY_WORDS.EASY;
        const randomPrompt = wordPool[Math.floor(Math.random() * wordPool.length)];
        const finalPrompt = drawingPrompt || randomPrompt;

        const newGame = await prisma.game.create({
            data: {
                lobbyName,
                startDate,
                endDate,
                voteEndDate,
                privacy: "PUBLIC",
                pictionaryWord: finalPrompt,
                maxParticipants: playerLimit,
                status: "ACTIVE",
                
                participants: {
                    create: {
                        userId: Number(creatorId)
                    },
                },
            },
            include: {
                participants: true,
            },
        });

        return res.status(201).json({
            success: true, 
            message: 'Game lobby created successfully',
            data: newGame,
        });

    } catch (error) {
        next (error);
    }
}

async function join(req, res, next) {
    try {
        const { gameId, joinCode } = req.body;
        const userId = req.userId;

        let game = null;

        if (joinCode) {
            game = await prisma.game.findUnique({
                where: { joinCode: joinCode },
                include: { _count: { select: { participants: true } } }
            });
        } else if (gameId) {
            game = await prisma.game.findUnique({
                where: { id: Number(gameId) },
                include: { _count: { select: { participants: true } } }
            });
        }

        if (!game) {
            return res.status(404).json({ message: "Game lobby not found "});
        }

        if (game.status === "CANCELLED") {
            return res.status(400).json({ message: "This challenge has been cancelled" });
        }

        if (game.status !== "ACTIVE") {
            return res.status(400).json({ message: "This game is no longer open" });
        }
        
        const today = new Date();
        if (today > game.endDate) {
            return res.status(400).json({ message: "This game has already finished "})
        }

        if (game.privacy === "PRIVATE" && game.joinCode !== joinCode) {
            return res.status(403).json({ 
                message: "Invalid or missing join code for this private game" 
            });
        }

        if (game.privacy === "SOLO") {
            return res.status(403).json({
                message: "Cannot join solo game"
            });
        }

        if (game._count.participants >= game.maxParticipants) {
            return res.status(400).json({ message: "This game lobby is already full" });
        }

        const participantCheck = await prisma.participant.findFirst({
            where: {
                gameId: game.id,
                userId: Number(userId)
            }
        });

        if (participantCheck) {
            return res.status(400).json({ message: "You are already in this game lobby" })
        }

        const newParticipant = await prisma.participant.create({
            data: {
                gameId: game.id,
                userId: Number(userId)
            }
        });

        return res.status(201).json({
            success: true, 
            message: "Successfully joined the game lobby",
            data: newParticipant
        });

    } catch (error) {
        next(error)
    }
}

async function submitDrawing(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);
        const { coordinates, distance = 0 } = req.body;

        const game = await prisma.game.findUnique({
            where: { id : gameId }
        });

        if (!game) {
            return res.status(404).json({ message: "Game lobby not found" });
        }

        let today = new Date();
        if(today > game.endDate || game.status !== "ACTIVE") {
            return res.status(400).json({ message: "This game has already finished" });
        }

        const participant = await prisma.participant.findFirst({
            where: {
                gameId: gameId,
                userId: Number(userId)
            }
        });

        if (!participant) {
            return res.status(403).json({ message: "You must join this lobby before submitting a drawing" });
        }

        const existingDrawing = await prisma.drawing.findFirst({
            where: {
                participantId: participant.id
            }
        });

        if (existingDrawing) {
            return res.status(400).json({
                success: false,
                message: "You have already submitted a drawing for this round"
            });
        }

        const newDrawing = await prisma.drawing.create({
            data: {
                participantId: participant.id,
                coordinates: coordinates,
                distance: Number(distance || 0),
                submittedAt: new Date(),
            }
        });

        return res.status(201).json({
            success: true,
            message: "Drawing has been submitted successfully",
            data: newDrawing
        });

    } catch (error) {
        next(error);
    }
}

// save PrivateDrawing
async function savePrivateDrawing(req, res, next){
    try {
        const userId = Number(req.userId);
        const { coordinates, distance = 0, promptName } = req.body;
        const now = new Date();

        const privateGame = await prisma.game.create({ 
            data: {
                hostId: userId,
                lobbyName: "Private Route",
                pictionaryWord: promptName || "Private Route",
                status: "COMPLETED",
                privacy: "SOLO",
                startDate: now,
                endDate: now,
                voteEndDate: now,
                maxParticipants: 1,
                participants: {
                    create: {
                        userId,
                        drawings: {
                            create: {
                                coordinates,
                                distance: Number(distance || 0),
                                submittedAt: now,
                            },
                        },
                    },
                },
            },
            include: {
                participants: {
                    include: {drawings: true},
                },
            },
        });
        return res.status(201).json({
            success: true,
            message: "Private route saved successfully",
            data: privateGame,
        });
    }catch (error) {
        next(error);
    }
}

async function getOpenGames(req, res, next) {
    try {
        const today = new Date();
        const userId = req.userId ?
        Number(req.userId) : null;

        await prisma.game.updateMany({
            where: {
                status: 'ACTIVE',
                startedAt: { not: null },
                voteEndDate: { lte: new Date() },
            },
            data: {
                status: 'COMPLETED',
            },
        });

        // Logged-in users see all open public games + any game they participate in 
        const whereClause = userId ? {
            OR: [
                {
                    status: "ACTIVE",
                    privacy: "PUBLIC",
                    endDate: { gt: today}
                },
                {
                    status: "ACTIVE",
                    participants: {
                        some: {userId}
                    }
                }
            ]
        } : {
            status: "ACTIVE",
            privacy: "PUBLIC",
            endDate: {gt: today}
        };

        const openGames = await prisma.game.findMany({
            where: whereClause,
            include: {
                _count:{
                    select: {participants: true}
                }
            },
            orderBy: {
                startDate: 'desc'
            }
        });
        const formattedGames = openGames.map((game) => ({
            ...game,
            participantsCount: game._count.participants,
        }));
        return res.status(200).json({
            success: true,
            data: formattedGames
        });
    } catch (error) {
        next(error);
    }
}

async function getPrivateGames(req, res, next) {
    try{
        const today = new Date();
        const userId = Number(req.userId);
            
        await prisma.game.updateMany({
            where: {
                status: 'ACTIVE',
                startedAt: { not: null },
                voteEndDate: { lte: new Date() },
            },
            data: {
                status: 'COMPLETED',
            },
        });

        const privateGames = await prisma.game.findMany({
            where: {
                status: "ACTIVE",
                privacy: "PRIVATE",
                endDate: {
                    gt: today
                },
                participants: {
                    some: {userId}
                }
            },
            include: {
                _count: {
                    select: {participants: true}
                }
            },
            orderBy: {
                startDate: 'desc'
            }
        });
        const formattedGames = privateGames.map((game) => ({
            ...game,
            participantsCount: game._count.participants,
        }));

        return res.status(200).json({
            success: true,
            data: formattedGames
        });
    } catch (error) {
        next(error);
    }
}

function normalizeJoinCode(code) {
    if (code === undefined || code === null) return "";
    return String(code).trim().toUpperCase();
}

function userIsParticipant(game, userId) {
    if (!userId) return false;
    const numericUserId = Number(userId);
    return game.participants.some(
        (participant) => participant.userId === numericUserId,
    );
}

function canViewGameLobby(game, userId, joinCodeQuery) {
    if (game.privacy === "PUBLIC") {
        return true;
    }

    if (game.privacy === "SOLO") {
        return userIsParticipant(game, userId);
    }

    if (game.privacy === "PRIVATE") {
        if (userIsParticipant(game, userId)) {
            return true;
        }

        const suppliedCode = normalizeJoinCode(joinCodeQuery);
        if (!suppliedCode || !game.joinCode) {
            return false;
        }

        return suppliedCode === game.joinCode;
    }

    return false;
}

function formatLobbyGame(game) {
    const sortedParticipants = [...game.participants].sort((a, b) => a.id - b.id);
    const hostUserId = game.hostId ?? sortedParticipants[0]?.userId ?? null;

    return {
        id: game.id,
        lobbyName: game.lobbyName,
        pictionaryWord: game.pictionaryWord,
        joinCode: game.joinCode,
        maxParticipants: game.maxParticipants,
        status: game.status,
        privacy: game.privacy,
        startDate: game.startDate,
        startedAt: game.startedAt,
        endDate: game.endDate,
        voteEndDate: game.voteEndDate,
        currentParticipants: sortedParticipants.length,
        hostUserId,
        host: game.host ?? null,
        participants: sortedParticipants.map((participant) => {
            const isHost = hostUserId === participant.userId;
            return {
                participantId: participant.id,
                userId: participant.userId,
                name: participant.user.name,
                isHost,
                isReady: isHost || Boolean(participant.isReady),
            };
        }),
    };
}

//get game information (eg partipants, status, privacy, etc)
async function getGameStatus(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const viewerUserId = req.userId ?? null;
        const joinCodeQuery = req.query.joinCode;

        let game = await prisma.game.findUnique({
            where: {
                id: gameId,
            },
            include: {
                host: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                participants: {
                    orderBy: { id: "asc" },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        if (!game) {
            return res.status(404).json({ message: "Game lobby not found" });
        }

        game = await syncGameStatus(prisma, game);

        if (!canViewGameLobby(game, viewerUserId, joinCodeQuery)) {
            const message =
                game.privacy === "PRIVATE"
                    ? "Join code required to view this private lobby"
                    : "You do not have access to this lobby";
            return res.status(403).json({ message });
        }

        return res.status(200).json({
            success: true,
            data: formatLobbyGame(game),
        });
    } catch (error) {
        next(error);
    }
}

async function getParticipatingGames(req, res, next) {
    try {
        const userId = Number(req.userId);

        await prisma.game.updateMany({
            where: {
                status: 'ACTIVE',
                startedAt: { not: null },
                voteEndDate: { lte: new Date() },
            },
            data: {
                status: 'COMPLETED',
            },
        });

        const participatingGames = await prisma.game.findMany({
            where: {
                participants: {
                    some: {
                        userId: userId,
                    },
                },
            },
            include: {
                host: {
                    select: { id: true, name: true },
                },
                participants: {
                    include: {
                        user: {
                            select: { id: true, name: true },
                        },
                    },
                },
            },
            orderBy: {
                startDate: 'desc',
            },
        });

        if (participatingGames.length === 0) {
            return res.status(200).json({ message: "You are not in any games" });
        }

        return res.status(200).json({
            success: true,
            data: participatingGames.map(formatLobbyGame),
        });
    } catch (error) {
        next(error);
    }
}


async function getDrawings(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);

        const participant = await prisma.participant.findFirst({
            where: {
                gameId: gameId,
                userId: Number(userId)
            }
        });

        if (!participant) {
            return res.status(403).json({ message: "Cannot view drawings of games you are not in" });
        }

        const drawings = await prisma.drawing.findMany({
            where: {
                participant: {
                    gameId
                }
            },
            include: {
                participant: {
                    select: {
                        user: {
                            select: {
                                id: true,
                                name: true
                            }
                        }
                    }
                }
            }
        });

        return res.status(200).json({
            success: true,
            data: drawings
        })
    } catch (error) {
        next(error);
    }
}

async function getVotes(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);

        const participant = await prisma.participant.findFirst({
            where: {
                gameId: gameId,
                userId: Number(userId)
            }
        });

        if (!participant) {
            return res.status(403).json({ message: "Cannot view votes of games you are not in" });
        }

        const votes = await prisma.participant.findMany({
            where: {
                gameId
            },
            select: {
                id: true,
                user: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                _count: {
                    select: {
                        received: true
                    }
                }
            },
            orderBy: {
                received: {
                    _count: "desc"
                }
            }
        });

        return res.status(200).json({
            success: true,
            data: votes
        });
    } catch (error) {
        next(error);
    }
}

async function castVote( req, res, next ) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);
        const { targetParticipantId } = req.body;

        let game = await prisma.game.findUnique({
            where: { id: gameId },
        });

        game = await syncGameStatus(prisma, game);

        if (!game) {
            return res.status(404).json({
                message: "Game lobby not found"
            });
        }
        if (game.status === "CANCELLED") {
            return res.status(400).json({
                message: "This challenge was cancelled"
            });
        }
        if(new Date() > game.voteEndDate) {
            return res.status(400).json({ message: "Voting has closed for this challenge" });
        }
        const voter = await prisma.participant.findFirst({
            where: {gameId, userId},
        });
        if (!voter) {
            return res.status(403).json({message: "You must join this lobby before voting"});
        }
        const target = await prisma.participant.findFirst({
            where: { id: Number(targetParticipantId), gameId },
        });
        if (!target) {
            return res.status(404).json({
                message: "Target participant not found in this game"
            });
        }
        if (voter.id === target.id) {
            return res.status(400).json({ message: "You cannot vote for your own drawing."});
        }
        const [vote] = await prisma.$transaction([
            prisma.vote.create({
                data: {
                    voterParticipant: voter.id,
                    targetParticipant: target.id,
                },
            }),
            prisma.participant.update({
                where: { id: target.id },
                data: {
                    score: { increment: 100 },
                },
            }),
        ]);
        return res.status(201).json({
            success: true,
            message: "Vote submitted successfully", 
            data: vote,
        });
    } catch (error) {
        if (error.code === "P2002") {
            return res.status(400).json({
                success: false,
                message: "You have already voted in this challenge",
            });
        }
        next(error);
    }
}

async function getScore(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);

        let game = await prisma.game.findUnique({
            where: { id: gameId },
            select: { id: true, status: true, voteEndDate: true },
        });

        game = await syncGameStatus(prisma, game);

        if (!game) {
            return res.status(404).json({
                success: false,
                message: "Game lobby not found",
            });
        }

        const participants = await prisma.participant.findMany({
            where: { gameId },
            select: {
                id: true,
                score: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            orderBy: [
                { score: "desc" },
                { id: "asc" },
            ],
        });

        const isParticipant = participants.some((p) => p.user.id === userId);
        if (!isParticipant) {
            return res.status(403).json({
                success: false,
                message: "You must be a participant in this game to view scores",
            });
        }
        
        return res.status(200).json({
            success: true,
            data: participants,
        });

    } catch (error) {
        next(error);
    }
}

async function getGameByJoinCode(req, res, next) {
    try {
        const joinCode = req.params.joinCode.trim().toUpperCase();

        let game = await prisma.game.findUnique({
            where: {
                joinCode
            },
            include: {
                host: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                participants: {
                    orderBy: { id: "asc" },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                }
            }
        });

        game = await syncGameStatus(prisma, game);

        if (!game) {
            return res.status(404).json({
                success: false,
                message: "Game lobby not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Game lobby found with join code",
            data: formatLobbyGame(game)
        });

    } catch (error) {
        next(error);
    }
}

async function start(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);

        let game = await prisma.game.findUnique({
            where: { id: gameId },
            include: {
                participants: {
                    orderBy: { id: "asc" },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        if (!game) {
            return res.status(404).json({
                success: false,
                message: "Game lobby not found",
            });
        }

        if (game.startedAt) {
            game = await syncGameStatus(prisma, game);
        }

        if (game.status !== "ACTIVE") {
            return res.status(400).json({
                success: false,
                message: "Cannot start a game that is no longer active",
            });
        }

        if (!game.hostId || game.hostId !== userId) {
            return res.status(403).json({
                success: false,
                message: "Only the host can start this challenge",
            });
        }

        if (game.startedAt) {
            return res.status(200).json({
                success: true,
                message: "Challenge already started",
                data: formatLobbyGame(game),
            });
        }

        const now = new Date();
        const playMs = game.endDate.getTime() - game.startDate.getTime();
        const voteMs = game.voteEndDate.getTime() - game.endDate.getTime();
        const endDate = new Date(now.getTime() + Math.max(playMs, 0));
        const voteEndDate = new Date(endDate.getTime() + Math.max(voteMs, 0));

        const updated = await prisma.game.update({
            where: { id: gameId },
            data: {
                startedAt: now,
                startDate: now,
                endDate,
                voteEndDate,
            },
            include: {
                participants: {
                    orderBy: { id: "asc" },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        return res.status(200).json({
            success: true,
            message: "Challenge started",
            data: formatLobbyGame(updated),
        });
    } catch (error) {
        next(error);
    }
}

async function setReady(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);
        const { ready } = req.body;

        let game = await prisma.game.findUnique({
            where: { id: gameId },
            include: {
                participants: {
                    orderBy: { id: "asc" },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        if (!game) {
            return res.status(404).json({
                success: false,
                message: "Game lobby not found",
            });
        }

        game = await syncGameStatus(prisma, game);

        if (game.status !== "ACTIVE") {
            return res.status(400).json({
                success: false,
                message: "Cannot update readiness for a game that is no longer active",
            });
        }

        const participant = game.participants.find(
            (member) => member.userId === userId,
        );
        if (!participant) {
            return res.status(403).json({
                success: false,
                message: "You must join this lobby before setting ready",
            });
        }

        if (game.hostId === userId) {
            return res.status(403).json({
                success: false,
                message: "The host is always ready",
            });
        }

        await prisma.participant.update({
            where: { id: participant.id },
            data: { isReady: ready },
        });
        participant.isReady = ready;

        return res.status(200).json({
            success: true,
            message: "Ready status updated",
            data: formatLobbyGame(game),
        });
    } catch (error) {
        next(error);
    }
}

async function leave(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);

        let game = await prisma.game.findUnique({
            where: { id: gameId },
            include: {
                participants: {
                    orderBy: { id: "asc" },
                },
            },
        });

        if (!game) {
            return res.status(404).json({
                success: false,
                message: "Game lobby not found",
            });
        }

        if (game.startedAt) {
            game = await syncGameStatus(prisma, game);
        }

        if (game.status !== "ACTIVE") {
            return res.status(400).json({
                success: false,
                message: "Cannot leave a game that is no longer active",
            });
        }

        if (game.startedAt) {
            return res.status(400).json({
                success: false,
                message: "Cannot leave after the challenge has started",
            });
        }

        const participant = game.participants.find((member) => member.userId === userId);
        if (!participant) {
            return res.status(403).json({
                success: false,
                message: "You are not in this lobby",
            });
        }

        if (game.hostId === userId) {
            return res.status(403).json({
                success: false,
                message: "The host must cancel the lobby instead of leaving",
            });
        }

        await prisma.participant.delete({
            where: { id: participant.id },
        });

        return res.status(200).json({
            success: true,
            message: "You left the lobby",
        });
    } catch (error) {
        next(error);
    }
}

async function cancel(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);

        let game = await prisma.game.findUnique({
            where: { id: gameId },
            include: {
                participants: {
                    orderBy: { id: "asc" },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        if (!game) {
            return res.status(404).json({
                success: false,
                message: "Game lobby not found",
            });
        }

        if (game.startedAt) {
            game = await syncGameStatus(prisma, game);
        }

        if (!game.hostId || game.hostId !== userId) {
            return res.status(403).json({
                success: false,
                message: "Only the host can cancel this challenge",
            });
        }

        if (game.status === "CANCELLED") {
            return res.status(200).json({
                success: true,
                message: "Challenge already cancelled",
                data: formatLobbyGame(game),
            });
        }

        if (game.status !== "ACTIVE") {
            return res.status(400).json({
                success: false,
                message: "Cannot cancel a game that is no longer active",
            });
        }

        if (game.startedAt) {
            return res.status(400).json({
                success: false,
                message: "Cannot cancel after the challenge has started",
            });
        }

        const updated = await prisma.game.update({
            where: { id: gameId },
            data: { status: "CANCELLED" },
            include: {
                participants: {
                    orderBy: { id: "asc" },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        return res.status(200).json({
            success: true,
            message: "Challenge cancelled",
            data: formatLobbyGame(updated),
        });
    } catch (error) {
        next(error);
    }
}

async function update(req, res, next) {
    try {
        const gameId = Number(req.params.id);
        const userId = Number(req.userId);

        const { lobbyName, status, endDate, pictionaryWord, maxParticipants } = req.body;

        let game = await prisma.game.findUnique({
            where: { id: gameId }
        });

        if (!game) {
            return res.status(404).json({
                success: false,
                message: "Game lobby not found"
            });
        }

        game = await syncGameStatus(prisma, game);

        if (!game.hostId || game.hostId !== userId) {
            return res.status(403).json({
                success: false,
                message: "Forbidden, only the game owner can make changes to this lobby"
            });
        }

        if (game.status != "ACTIVE") {
            return res.status(400).json({
                success: false,
                message: "Cannot update a game that is no longer active"
            });
        }

        const updateData = {};
        if (lobbyName !== undefined) updateData.lobbyName = lobbyName;
        if (status !== undefined) updateData.status = status;
        if (endDate !== undefined) updateData.endDate = new Date(endDate);;
        if (pictionaryWord !== undefined) updateData.pictionaryWord = pictionaryWord;
        if (maxParticipants !== undefined) updateData.maxParticipants = maxParticipants;

        const updatedGame = await prisma.game.update({
            where: { id: gameId },
            data: updateData
        });

        return res.status(200).json({
            success: true,
            message: "Game lobby updated successfully",
            data: updatedGame
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    create,
    createWeekly,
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
}