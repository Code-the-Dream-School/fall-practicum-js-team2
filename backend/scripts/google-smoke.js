/**
 * Smoke test for the Google OAuth endpoint.
 *
 * Boots the real Express app on a random port, stubs GoogleAuth.verifyCode
 * so it can run offline and repeatedly without single-use Google codes,
 * verifies database creation and JWT auth, and removes the throwaway user.
 *
 * Usage:  npm run smoke:google | grep -vE "^prisma:query|^(GET|POST|PUT|PATCH|DELETE) "
 */
const app = require('../src/app');
const prisma = require('../src/config/prisma');
const GoogleAuth = require('../src/utils/googleAuth'); 

const run = `smoke-google-${Date.now()}`;
const mockGoogleProfile = {
  googleId: `google-sub-${Date.now()}`,
  email: `${run}@example.com`,
  // Intentionally > 30 chars to verify the @db.VarChar(30) slice guard
  name: 'Google Smoke Tester With A Very Long Name',
  picture: 'https://example.com',
};

let passed = 0;
let failed = 0;
function check(label, ok, extra = '') {
  if (ok) {
    passed += 1;
    console.log(`  ok   ${label}`);
  } else {
    failed += 1;
    console.log(`  FAIL ${label} ${extra}`);
  }
}

async function main() {
  // Stub GoogleAuth.verifyCode for deterministic smoke testing
  const originalVerifyCode = GoogleAuth.verifyCode;
  GoogleAuth.verifyCode = async (code) => {
    if (code === 'valid-google-code') {
      return mockGoogleProfile;
    }
    throw new Error('Invalid grant: bad authorization code');
  };

  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api/auth`;

  const call = async (path, { method = 'POST', body, token } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };

  try {
    console.log('google auth smoke test');

    // Missing code -> 400
    const missing = await call('/googleLogin', { body: {} });
    check('missing code returns 400', missing.status === 400, `got ${missing.status}`);

    // Invalid/expired code -> 401
    const invalid = await call('/googleLogin', { body: { code: 'bad-code' } });
    check('invalid code returns 401', invalid.status === 401, `got ${invalid.status}`);

    // Valid code (first-time user creation) -> 200
    const firstLogin = await call('/googleLogin', { body: { code: 'valid-google-code' } });
    check('first Google login returns 200', firstLogin.status === 200, `got ${firstLogin.status}`);
    check(
      'returns public user with sliced name (<= 30 chars) and no password hash',
      typeof firstLogin.data.user?.id === 'number' &&
        firstLogin.data.user?.email === mockGoogleProfile.email &&
        firstLogin.data.user?.name?.length === 30 &&
        !('hashedPassword' in (firstLogin.data.user || {})) &&
        !('hashed_password' in (firstLogin.data.user || {}))
    );
    check('returns a JWT token', typeof firstLogin.data.token === 'string');

    const userId = firstLogin.data.user?.id;
    const token = firstLogin.data.token;

    // Verify generated bcrypt password hash is stored in DB
    const stored = await prisma.user.findUnique({ where: { email: mockGoogleProfile.email } });
    check(
      'random password is stored as a valid bcrypt hash',
      !!stored && /^\$2[aby]\$/.test(stored.hashedPassword)
    );

    // Repeat Google login finds existing user instead of creating duplicate
    const secondLogin = await call('/googleLogin', { body: { code: 'valid-google-code' } });
    check(
      'repeat Google login returns the same user id',
      secondLogin.status === 200 && secondLogin.data.user?.id === userId,
      `got ${secondLogin.status}, id ${secondLogin.data.user?.id}`
    );

    // Returned JWT works with GET /me
    const meRes = await call('/me', { method: 'GET', token });
    check(
      'GET /me with Google JWT returns the user',
      meRes.status === 200 && meRes.data.user?.email === mockGoogleProfile.email,
      `got ${meRes.status}`
    );
  } finally {
    GoogleAuth.verifyCode = originalVerifyCode;
    await prisma.user.deleteMany({ where: { email: { contains: run } } });
    await prisma.$disconnect();
    server.close();
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});