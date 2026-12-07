export interface BackgroundAsset {
  bytes: ArrayBuffer;
  dataUrl: string;
  name: string;
}

export interface NameplateOptions {
  textScale: number;
  textVerticalPosition: number;
  backgroundEnabled: boolean;
  backgroundScale: number;
  background?: BackgroundAsset;
}

export const DEFAULT_NAMEPLATE_OPTIONS: NameplateOptions = {
  textScale: 0.75,
  textVerticalPosition: 0,
  backgroundEnabled: true,
  backgroundScale: 1,
};

export const PLAIN_NAMEPLATE_OPTIONS: NameplateOptions = {
  textScale: 1,
  textVerticalPosition: 0,
  backgroundEnabled: false,
  backgroundScale: 1,
};

export const NAMEPLATE_ASPECT_RATIO = 11223 / 5328;
