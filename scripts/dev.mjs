import { spawn } from 'child_process';

const processes = [
  spawn('npm --prefix server run dev', {
    stdio: 'inherit',
    shell: true,
  }),
  spawn('npm --prefix client run dev', {
    stdio: 'inherit',
    shell: true,
  }),
];

function shutdown(signal) {
  for (const proc of processes) {
    if (!proc.killed) {
      proc.kill(signal);
    }
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const proc of processes) {
  proc.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`Child process exited with code ${code}`);
    }
  });
}
