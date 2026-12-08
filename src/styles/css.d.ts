// The content script build loads .css files as text (esbuild "text" loader).
declare module "*.css" {
  const css: string;
  export default css;
}
