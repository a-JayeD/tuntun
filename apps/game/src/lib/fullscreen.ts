/** On phones the app already fills the screen, sideways. Only a browser has to ask (see fullscreen.web.ts). */
export const installed = () => true;
export const canFill = () => false;
export const isFilled = () => true;
export const fill = async (): Promise<boolean> => true;
export const unfill = async () => {};
