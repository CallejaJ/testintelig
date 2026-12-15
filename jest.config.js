/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  testPathIgnorePatterns: ["/node_modules/", "/.next/", "/out/", "/tests/e2e/"],
  moduleNameMapper: {
    // `server-only` throws outside React Server Components; tests import server modules directly.
    "^server-only$": "<rootDir>/lib/__mocks__/server-only.ts",
    "^@/(.*)$": "<rootDir>/$1",
  },
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        // Transpile without type checking so tests never block the build.
        tsconfig: {
          module: "commonjs",
          moduleResolution: "node",
          esModuleInterop: true,
          resolveJsonModule: true,
        },
      },
    ],
  },
};
