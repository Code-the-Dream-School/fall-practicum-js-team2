const prisma = require('../config/prisma');

// GET/api/user/profile (requires a valid token)
async function getUserProfile(req, res, next) {
    try {
        const userId = Number(req.userId);
        const participations = await prisma.participant.findMany({
            where: {userId},
            include: {
                drawings: true,
                game: {
                    include: {
                        participants: {
                            select: {
                                id: true,
                                userId: true,
                                _count: {
                                    select: { received: true },
                                },
                            },
                            orderBy: {
                                received: {_count: 'desc'},
                            },
                        },
                    },
                },
            },
            orderBy: {
                updatedAt: 'desc',
            },
        });
        let routesCompleted = 0;
        let totalDistance = 0;
        const routes = [];
        const awards = {
            firstPlace: 0,
            secondPlace: 0,
            thirdPlace: 0,

        };

        for (const participation of participations) {
            const {drawings: drawing, game} = participation;

            if (drawing) {
                routesCompleted += 1;
                totalDistance += Number(drawing.distance || 0);
                routes.push({
                    id: drawing.id,
                    promptName: game.pictionaryWord,
                    visibility: game.privacy === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE',
                    distance: drawing.distance,
                    coordinates: drawing.coordinates,
                    submittedAt: drawing.submittedAt,
                });
            }

            // Count the total user 1st, 2nd, and 3rd place finishes once voting closes or game is COMPLETED
            const isFinished = game.status === 'COMPLETED' || 
            (game.status === 'ACTIVE' &&  new Date() > game.voteEndDate);
            if (isFinished && game.privacy !== 'SOLO') {
                const rankIndex = game.participants.findIndex( (p) => p.userId === userId );
                const userEntry = game.participants[rankIndex];

                if (userEntry && userEntry._count.received > 0) {
                    if (rankIndex === 0) awards.firstPlace += 1;
                    else if (rankIndex === 1) awards.secondPlace += 1;
                    else if (rankIndex === 2) awards.thirdPlace += 1;
                }
            }
        }

        return res.status(200).json({
            success: true,
            data: {
                routesCompleted,
                totalDistance: 
                Number(totalDistance.toFixed(1)),
                routes,
                awards,
            },
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { getUserProfile };