module.exports = {
  // Run format, type-check, lint, knip and (unless only Markdown docs changed) vitest on every commit
  // https://github.com/okonet/lint-staged
  "*": (stagedFiles) => {
    const tasks = [
      // Format first: everything below then verifies what actually gets committed.
      `pnpm run format`,
      `pnpm run type-check`,
      `pnpm run lint`,
      `pnpm run knip`,
    ];

    // Markdown docs (README, CLAUDE.md, skills...) are read by no test. The `.md` pages
    // under `public/` are, so they still count as code here.
    const isOnlyDocs = stagedFiles.every((file) => {
      // lint-staged passes absolute paths and runs from the repo root
      return (
        file.endsWith(".md") && !file.startsWith(`${process.cwd()}/public/`)
      );
    });

    if (!isOnlyDocs) {
      tasks.push(`pnpm run vitest --run --reporter=verbose`);
    }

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
