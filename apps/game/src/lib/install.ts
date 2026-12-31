export type Device = "android" | "iphone" | "other";
export const device: Device = "other";
/** Already the app: nothing to offer. */
export const isApp = () => true;
export const askToInstall = async (): Promise<boolean> => false;
export const canAsk = () => false;
