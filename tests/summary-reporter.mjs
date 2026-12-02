// Custom node:test reporter that writes a Markdown table of results.
// In GitHub Actions it is pointed at $GITHUB_STEP_SUMMARY, so each pipeline
// run shows a checklist of every challenge exploit and scoring check.
export default async function* summaryReporter(source) {
  const rows = [];
  let failed = 0;
  for await (const event of source) {
    if ((event.type === 'test:pass' || event.type === 'test:fail') && event.data.nesting === 0
        && event.data.details?.type !== 'suite') {
      const ok = event.type === 'test:pass';
      if (!ok) failed++;
      const ms = Math.round(event.data.details?.duration_ms ?? 0);
      const why = ok ? '' : String(event.data.details?.error?.cause?.message || event.data.details?.error?.message || '')
        .split('\n')[0].replace(/\|/g, '\\|').slice(0, 160);
      rows.push(`| ${ok ? '✅' : '❌'} | ${event.data.name.replace(/\|/g, '\\|')} | ${ms} ms | ${why} |`);
    }
  }
  yield `## 🍿 SnackShack challenge tests\n\n`;
  yield failed
    ? `**${failed} of ${rows.length} checks failed.** The site was not deployed.\n\n`
    : `**All ${rows.length} checks passed.** Every exploit works and scoring is tracked correctly.\n\n`;
  yield `| | Check | Time | Failure |\n|---|---|---|---|\n${rows.join('\n')}\n`;
}
