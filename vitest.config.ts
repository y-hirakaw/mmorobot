import { availableParallelism } from 'node:os';
import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vite.config.ts';

export default mergeConfig(base, defineConfig({
  test: {
    // 何も書かないとコアを1つ空ける。2コアの所では1つずつになってしまう
    maxWorkers: availableParallelism(),
    // ほかの作業と重なって遅くなっただけで落ちないようにする
    testTimeout: 30000,
  },
}));
