module.exports = {
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.test.js"],
  testPathIgnorePatterns: ["/node_modules/", "/.aws-sam/"],
  modulePathIgnorePatterns: ["/.aws-sam/"],
};