#!/usr/bin/env node
/**
 * AgroEdge Vision CLI
 * Copyright (c) 2026 n1khy. Licensed under Apache-2.0.
 */

const { spawn } = require('child_process');
const path = require('path');

const daemonScript = path.join(__dirname, '..', 'server', 'daemon.py');
const port = process.env.PORT || '8080';

console.log('AgroEdge Vision - Starting Offline Field Hub on http://localhost:' + port);

const proc = spawn('python3', [daemonScript], {
  stdio: 'inherit',
  env: { ...process.env, PORT: port }
});

proc.on('error', (err) => {
  console.error('Failed to start AgroEdge backend daemon:', err.message);
  process.exit(1);
});

proc.on('close', (code) => {
  process.exit(code || 0);
});
