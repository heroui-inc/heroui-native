#!/usr/bin/env bun

if (process.versions.bun) {
  await import('./cli.ts');
} else {
  console.error('heroui-nitro requires Bun, as NitroUI does. Install it from https://bun.com/docs/installation');
  process.exitCode = 1;
}
