'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const serverPath = path.join(__dirname, '..', 'src', 'server.js');

test('server JavaScript parses successfully', () => {
  const result = spawnSync(process.execPath, ['--check', serverPath], {
    encoding: 'utf8'
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('server rejects malformed ROUTES_JSON at startup', () => {
  const result = spawnSync(process.execPath, [serverPath], {
    encoding: 'utf8',
    timeout: 5000,
    env: { ...process.env, ROUTES_JSON: '{invalid-json' }
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ROUTES_JSON must be valid JSON/);
});
