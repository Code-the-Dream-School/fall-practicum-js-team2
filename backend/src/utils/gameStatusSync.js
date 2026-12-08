/**
 * Syncs a game's status from ACTIVE to COMPLETED if voteEndDate has passed.
 * Approach: Lazy evaluation on read/access.
 */
async function syncGameStatus(prisma, game) {
  if (!game) return null;

  if (
    game.status === 'ACTIVE' &&
    Boolean(game.startedAt) &&
    game.voteEndDate &&
    new Date() >= new Date(game.voteEndDate)
  ) {
    await prisma.game.update({
      where: { id: game.id },
      data: { status: 'COMPLETED' },
    });
    game.status = 'COMPLETED';
  }

  return game;
}

module.exports = { syncGameStatus };