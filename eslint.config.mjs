import next from "eslint-config-next/core-web-vitals";
export default [
  ...next,
  { settings: { next: { rootDir: "src/apps/web/" } } },
  {
    ignores: ["**/.next/**", "**/public/**", "**/dist/**", "**/next-env.d.ts"],
  },
];
