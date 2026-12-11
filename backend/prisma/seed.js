/**
 * Idempotent demo/dev seed. Safe on a shared dev DB: only touches @vango.demo users
 * and games with [Demo] lobby names (plus join code DEMO01).
 *
 * Usage: ALLOW_SEED=true npx prisma db seed
 */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const SALT_ROUNDS = 10;
const DEMO_EMAIL_DOMAIN = "@vango.demo";
const DEMO_LOBBY_PREFIX = "[Demo]";
const DEMO_PASSWORD = "VangoDemo1!";

const DEMO_USERS = [
  { email: `alex${DEMO_EMAIL_DOMAIN}`, name: "Alex" },
  { email: `sam${DEMO_EMAIL_DOMAIN}`, name: "Sam" },
  { email: `jordan${DEMO_EMAIL_DOMAIN}`, name: "Jordan" },
  { email: `riley${DEMO_EMAIL_DOMAIN}`, name: "Riley" },
];

/** @typedef {{ lobbyName: string; privacy: 'PUBLIC'|'PRIVATE'; joinCode?: string; pictionaryWord: string; maxParticipants: number; hostEmail: string; participantEmails: string[] }} GameSpec */

/** @type {GameSpec[]} */
const GAME_SPECS = [
  {
    lobbyName: `${DEMO_LOBBY_PREFIX} Heart Walk`,
    privacy: "PUBLIC",
    pictionaryWord: "Heart",
    maxParticipants: 5,
    hostEmail: `alex${DEMO_EMAIL_DOMAIN}`,
    participantEmails: [`alex${DEMO_EMAIL_DOMAIN}`, `sam${DEMO_EMAIL_DOMAIN}`],
  },
  {
    lobbyName: `${DEMO_LOBBY_PREFIX} Star Trek`,
    privacy: "PUBLIC",
    pictionaryWord: "Star",
    maxParticipants: 5,
    hostEmail: `sam${DEMO_EMAIL_DOMAIN}`,
    participantEmails: [`sam${DEMO_EMAIL_DOMAIN}`, `jordan${DEMO_EMAIL_DOMAIN}`],
  },
  {
    lobbyName: `${DEMO_LOBBY_PREFIX} Swan Lake`,
    privacy: "PUBLIC",
    pictionaryWord: "Swan",
    maxParticipants: 5,
    hostEmail: `jordan${DEMO_EMAIL_DOMAIN}`,
    participantEmails: [`jordan${DEMO_EMAIL_DOMAIN}`, `riley${DEMO_EMAIL_DOMAIN}`],
  },
  {
    lobbyName: `${DEMO_LOBBY_PREFIX} Square One`,
    privacy: "PUBLIC",
    pictionaryWord: "Square",
    maxParticipants: 5,
    hostEmail: `riley${DEMO_EMAIL_DOMAIN}`,
    participantEmails: [
      `riley${DEMO_EMAIL_DOMAIN}`,
      `alex${DEMO_EMAIL_DOMAIN}`,
      `sam${DEMO_EMAIL_DOMAIN}`,
    ],
  },
  {
    lobbyName: `${DEMO_LOBBY_PREFIX} VIP Private`,
    privacy: "PRIVATE",
    joinCode: "DEMO01",
    pictionaryWord: "Heart",
    maxParticipants: 5,
    hostEmail: `alex${DEMO_EMAIL_DOMAIN}`,
    participantEmails: [
      `alex${DEMO_EMAIL_DOMAIN}`,
      `sam${DEMO_EMAIL_DOMAIN}`,
      `jordan${DEMO_EMAIL_DOMAIN}`,
    ],
  },
  {
    lobbyName: `${DEMO_LOBBY_PREFIX} Packed Lobby`,
    privacy: "PUBLIC",
    pictionaryWord: "Star",
    maxParticipants: 4,
    hostEmail: `alex${DEMO_EMAIL_DOMAIN}`,
    participantEmails: DEMO_USERS.map((u) => u.email),
  },
];

function relativeDates() {
  const now = new Date();
  const endDate = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const voteEndDate = new Date(endDate.getTime() + 1 * 24 * 60 * 60 * 1000);
  return { now, endDate, voteEndDate };
}

function refuse(message) {
  console.error(message);
  process.exit(1);
}

async function main() {
  if (process.env.ALLOW_SEED !== "true") {
    refuse(
      "Refusing to seed: set ALLOW_SEED=true in the environment (e.g. ALLOW_SEED=true npx prisma db seed)."
    );
  }

  if (!process.env.DATABASE_URL) {
    refuse("DATABASE_URL is not set. Configure backend/.env and try again.");
  }

  const prisma = new PrismaClient();

  try {
    await prisma.$connect();
  } catch (err) {
    console.error(
      "Could not connect to the database. Check DATABASE_URL and network access."
    );
    console.error(err.message || err);
    process.exit(1);
  }

  const nonDemoUserWhere = {
    NOT: { email: { endsWith: DEMO_EMAIL_DOMAIN } },
  };
  const nonDemoGameWhere = {
    OR: [
      { NOT: { lobbyName: { startsWith: DEMO_LOBBY_PREFIX } } },
      { host: { NOT: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } },
    ],
  };

  let userIdsByEmail;
  let gameSummaries;

  try {
    console.log("Seeding demo users…");
    const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, SALT_ROUNDS);

    await prisma.$transaction(
      async (tx) => {
      const beforeUserCount = await tx.user.count({ where: nonDemoUserWhere });
      const beforeGameCount = await tx.game.count({ where: nonDemoGameWhere });

      userIdsByEmail = new Map();

      for (const spec of DEMO_USERS) {
        const user = await tx.user.upsert({
          where: { email: spec.email },
          create: {
            email: spec.email,
            name: spec.name,
            hashedPassword,
          },
          update: {
            name: spec.name,
            hashedPassword,
          },
        });
        userIdsByEmail.set(spec.email, user.id);
        console.log(`  upserted user ${spec.email} (id ${user.id})`);
      }

      const demoHostIds = [...userIdsByEmail.values()];
      const { now, endDate, voteEndDate } = relativeDates();

      console.log("Seeding demo games…");
      gameSummaries = [];

      for (const spec of GAME_SPECS) {
        const hostId = userIdsByEmail.get(spec.hostEmail);
        if (!hostId) {
          throw new Error(`Unknown host email: ${spec.hostEmail}`);
        }

        const baseData = {
          lobbyName: spec.lobbyName,
          pictionaryWord: spec.pictionaryWord,
          status: "ACTIVE",
          privacy: spec.privacy,
          joinCode: spec.privacy === "PRIVATE" ? spec.joinCode ?? null : null,
          startDate: now,
          endDate,
          voteEndDate,
          startedAt: null,
          maxParticipants: spec.maxParticipants,
          hostId,
        };

        let game;
        if (spec.joinCode) {
          game = await tx.game.upsert({
            where: { joinCode: spec.joinCode },
            create: {
              ...baseData,
              participants: {
                create: { userId: hostId },
              },
            },
            update: baseData,
          });
        } else {
          const existing = await tx.game.findFirst({
            where: {
              lobbyName: spec.lobbyName,
              hostId,
            },
          });

          if (existing) {
            game = await tx.game.update({
              where: { id: existing.id },
              data: baseData,
            });
          } else {
            game = await tx.game.create({
              data: {
                ...baseData,
                participants: {
                  create: { userId: hostId },
                },
              },
            });
          }
        }

        const participantIds = [
          ...new Set(
            spec.participantEmails.map((email) => {
              const id = userIdsByEmail.get(email);
              if (!id) throw new Error(`Unknown participant email: ${email}`);
              return id;
            })
          ),
        ];

        for (const userId of participantIds) {
          await tx.participant.upsert({
            where: {
              userGame: { userId, gameId: game.id },
            },
            create: { userId, gameId: game.id },
            update: {},
          });
        }

        const participantCount = await tx.participant.count({
          where: { gameId: game.id },
        });

        gameSummaries.push({
          id: game.id,
          lobbyName: spec.lobbyName,
          privacy: spec.privacy,
          joinCode: spec.joinCode ?? null,
          pictionaryWord: spec.pictionaryWord,
          participants: participantCount,
          maxParticipants: spec.maxParticipants,
        });

        console.log(
          `  upserted game "${spec.lobbyName}" (id ${game.id}, ${participantCount} participants)`
        );
      }

      const afterUserCount = await tx.user.count({ where: nonDemoUserWhere });
      const afterGameCount = await tx.game.count({ where: nonDemoGameWhere });

      if (
        beforeUserCount !== afterUserCount ||
        beforeGameCount !== afterGameCount
      ) {
        throw new Error(
          "Non-demo row counts changed during seed; aborting transaction."
        );
      }
      },
      { maxWait: 10_000, timeout: 60_000 }
    );
  } catch (err) {
    console.error("Seed failed:", err.message || err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }

  console.log("\nSeed complete.");
  console.log(`Users (${DEMO_USERS.length}):`);
  for (const u of DEMO_USERS) {
    console.log(`  ${u.email} / password: ${DEMO_PASSWORD}`);
  }
  console.log(`Games (${gameSummaries.length}):`);
  for (const g of gameSummaries) {
    const code = g.joinCode ? ` joinCode=${g.joinCode}` : "";
    console.log(
      `  [${g.id}] ${g.lobbyName} (${g.privacy}, ${g.pictionaryWord}) ${g.participants}/${g.maxParticipants} players${code}`
    );
  }
}

main();