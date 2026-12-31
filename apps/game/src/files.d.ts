declare module "*.ttf" {
  const file: number;
  export default file;
}
declare module "react-dom" {
  export function createPortal(children: import("react").ReactNode, container: Element): import("react").ReactPortal;
}
