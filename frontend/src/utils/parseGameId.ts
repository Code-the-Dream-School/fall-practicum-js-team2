export function parseGameId(id: string | undefined): number | null {
  if (!id) {
    return null;
  }

  const challengeId = Number(id);

  if (!Number.isInteger(challengeId) || challengeId <= 0) {
    return null;
  }

  return challengeId;
}
