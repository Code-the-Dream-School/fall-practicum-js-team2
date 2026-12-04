export function buildLobbyInviteMessage(name: string, joinCode: string) {
  return `Join "${name}" on VanGo. Enter lobby code ${joinCode} in the app to play.`;
}

export async function copyText(value: string) {
  if (!navigator.clipboard?.writeText) {
    throw new Error("Copy isn't available in this browser.");
  }
  await navigator.clipboard.writeText(value);
}