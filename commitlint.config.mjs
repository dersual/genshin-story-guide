export default {
  ignores: [(message) => message.split(/\r?\n/, 1)[0] === "Squashed commit of the following:"],
  rules: {
    "header-trim": [2, "always"],
    "subject-empty": [2, "never"],
    "type-empty": [2, "never"],
    "type-enum": [2, "always", ["feat", "fix", "docs", "chore", "refactor", "style"]],
  },
};
