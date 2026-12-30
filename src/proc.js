import { spawn } from 'node:child_process';

/**
 * Run an executable with an argument array (never a shell) and collect output.
 * Resolves with { code, stdout, stderr, timedOut } — callers decide what a
 * non-zero exit means. Spawn errors (e.g. missing binary) reject.
 */
export function runProcess(command, args, options = {}) {
  const {
    cwd,
    timeoutMs = 10 * 60 * 1000,
    onStdout,
    onStderr,
    maxBuffer = 1024 * 1024
  } = options;

  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(command, args, { cwd, windowsHide: true, env: process.env });
    } catch (error) {
      reject(error);
      return;
    }

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    const append = (current, chunk) => {
      const next = current + chunk;
      return next.length > maxBuffer ? next.slice(-maxBuffer) : next;
    };

    child.stdout?.on('data', (data) => {
      const text = data.toString();
      stdout = append(stdout, text);
      onStdout?.(text);
    });

    child.stderr?.on('data', (data) => {
      const text = data.toString();
      stderr = append(stderr, text);
      onStderr?.(text);
    });

    child.on('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error.code === 'ENOENT') {
        const wrapped = new Error(`Required program "${command}" was not found on this computer.`);
        wrapped.code = 'ENOENT';
        wrapped.command = command;
        reject(wrapped);
      } else {
        reject(error);
      }
    });

    child.on('close', (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code, signal, stdout, stderr, timedOut });
    });
  });
}

export function lastLines(text, count = 4) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-count)
    .join(' ')
    .slice(0, 500);
}

export function friendlySpawnError(error, hint) {
  if (error?.code === 'ENOENT') {
    return new Error(`${error.message}${hint ? ` ${hint}` : ''}`);
  }
  return error;
}
