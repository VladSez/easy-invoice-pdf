module.exports = {
  // Run format, type-check and vitest on all changes to files (plus the security check when a
  // workflow changes). Lint and knip are left to CI, to keep commits quick
  // https://github.com/okonet/lint-staged
  "*": (stagedFiles) => {
    const tasks = [
      // Format first: everything below then verifies what actually gets committed.
      `pnpm run format`,
      `pnpm run type-check`,
      `pnpm run vitest --run --reporter=verbose`,
    ];

    // zizmor checks GitHub Actions workflows https://docs.zizmor.sh/
    if (
      stagedFiles.some((file) => {
        return file.includes("/.github/");
      })
    ) {
      tasks.push(`pnpm run check-github-actions-security`);
    }

    return tasks;
  },
};
