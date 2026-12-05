declare module '*.css';

declare module '*?raw' {
  const Content: string;
  export default Content;
}
