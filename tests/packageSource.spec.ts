import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test, expect } from '@playwright/test';

/** scripts/package-source.js: local setup must rebuild a package whose source changed although its version did not. */
const script = path.join(__dirname, '..', 'scripts', 'package-source.js');
const run = (...args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

function makePackage(files: Record<string, string>): { folder: string; tarball: string; write: (name: string, text: string) => void } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'package-source-'));
  const folder = path.join(root, 'package');
  const write = (name: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
    fs.writeFileSync(path.join(folder, name), text);
  };
  for (const [name, text] of Object.entries(files)) write(name, text);
  const tarball = path.join(root, 'package-1.0.0.tgz');
  fs.writeFileSync(tarball, 'tarball');
  return { folder, tarball, write };
}

const FILES = {
  'package.json': JSON.stringify({ name: 'x', version: '1.0.0', files: ['dist', 'agent'] }),
  'tsconfig.json': '{}',
  'src/index.ts': 'export const a = 1;\nexport const b = 2;\n',
  'agent/agent.ps1': 'Write-Output 1\n',
  'dist/index.js': 'built',
  'tests/x.spec.ts': 'test',
};

test.describe('package-source', () => {
  test('a tarball matches the source it was recorded for, and not one that changed under the same version', () => {
    const p = makePackage(FILES);
    expect(run('write', p.folder, p.tarball).status).toBe(0);
    expect(run('check', p.folder, p.tarball).status).toBe(0);

    p.write('src/index.ts', 'export const a = 1;\nexport const b = 3;\n');
    expect(run('check', p.folder, p.tarball).status).toBe(1);
  });

  test('a new source file and a changed shipped file count; dist and tests do not', () => {
    const p = makePackage(FILES);
    run('write', p.folder, p.tarball);
    p.write('dist/index.js', 'built again');
    p.write('tests/x.spec.ts', 'another test');
    expect(run('check', p.folder, p.tarball).status).toBe(0);

    p.write('agent/agent.ps1', 'Write-Output 2\n');
    expect(run('check', p.folder, p.tarball).status).toBe(1);
    run('write', p.folder, p.tarball);
    p.write('src/more/new.ts', 'export {};\n');
    expect(run('check', p.folder, p.tarball).status).toBe(1);
  });

  test('Windows line endings are the same source', () => {
    const p = makePackage(FILES);
    run('write', p.folder, p.tarball);
    p.write('src/index.ts', FILES['src/index.ts'].replace(/\n/g, '\r\n'));
    expect(run('check', p.folder, p.tarball).status).toBe(0);
  });

  test('no record or no tarball means "build it"; a wrong command line is a usage error', () => {
    const p = makePackage(FILES);
    expect(run('check', p.folder, p.tarball).status).toBe(1);
    run('write', p.folder, p.tarball);
    fs.rmSync(p.tarball);
    expect(run('check', p.folder, p.tarball).status).toBe(1);
    const wrong = run('look', p.folder, p.tarball);
    expect(wrong.status).toBe(2);
    expect(wrong.stderr).toContain('usage: node scripts/package-source.js');
  });
});
