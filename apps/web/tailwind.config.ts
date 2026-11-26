import designConfig from '../../replica/design/tailwind.config';
import type { Config } from 'tailwindcss';

const config: Config = {
  ...designConfig,
  content: ['./src/**/*.{ts,tsx,mdx}'],
};

export default config;
