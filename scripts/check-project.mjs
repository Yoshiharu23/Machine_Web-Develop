import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// Include new, non-ignored files so the same check works before committing.
const files = [...new Set(execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
  encoding: 'utf8',
}).split('\0').filter(Boolean))];
const errors = [];
const documents = files.filter((path) => path.endsWith('.md') && existsSync(path));

for (const path of documents) {
  const content = readFileSync(path, 'utf8');
  let fence = null;
  for (const [index, line] of content.split(/\r?\n/).entries()) {
    if (/[^\S\r\n]+$/.test(line)) errors.push(`${path}:${index + 1}: trailing whitespace`);
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
      continue;
    }
    if (fence) continue;
    // This repository uses inline Markdown links; external links and anchors
    // are intentionally not fetched or validated by this offline check.
    for (const match of line.matchAll(/!?\[[^\]]*\]\((<[^>]+>|[^\s)]+)(?:\s+"[^"]*")?\)/g)) {
      const link = match[1].replace(/^<|>$/g, '');
      if (/^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(link)) continue;
      let target;
      try {
        target = decodeURIComponent(link.split(/[?#]/, 1)[0]);
      } catch {
        errors.push(`${path}:${index + 1}: invalid link encoding: ${link}`);
        continue;
      }
      if (target && !existsSync(resolve(dirname(path), target))) {
        errors.push(`${path}:${index + 1}: missing local link: ${link}`);
      }
    }
  }
  if (fence) errors.push(`${path}: unclosed code fence`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked ${documents.length} Markdown files: local links, whitespace, and code fences.`);
}
