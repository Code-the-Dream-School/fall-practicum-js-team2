/**
 * Syncs a game's status from ACTIVE to COMPLETED if voteEndDate has passed.
 * Approach: Lazy evaluation on read/access.
 */
async function syncGameStatus(prisma, game) {
  if (!game) return null;

  if (
    game.status === 'ACTIVE' &&
    game.voteEndDate &&
    new Date() >= new Date(game.voteEndDate)
  ) {
    return prisma.game.update({
      where: { id: game.id },
      data: { status: 'COMPLETED' },
    });
  }

  return game;
}
