import type { GstsConfig } from 'genshin-ts';

const config: GstsConfig = {
  lang: 'zh-CN',
  compileRoot: './src',
  entries: ['./graphs'],
  outDir: './dist'
  // No automatic save injection. Bind the real empty editor graph first.
};
export default config;
