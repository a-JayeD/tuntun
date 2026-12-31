/** Every line that has a Bangla version, by its English. Filled in by the files beside this one and by the chapters themselves. */
export const BANGLA: Record<string, string> = {};
/** Write a line in both languages at once. The English is what the game passes around; the Bangla is found again by it. */
export const t = (english: string, bangla: string): string => { BANGLA[english] = bangla; return english; };
