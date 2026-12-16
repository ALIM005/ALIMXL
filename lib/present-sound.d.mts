export interface SoundDef {
  id: string;
  label: string;
}
export const SOUNDS: SoundDef[];
export const SOUND_IDS: string[];
export function soundLength(id: string): number;
export function playSound(id: string): number;
export function startSound(id: string, loop: boolean): () => void;
