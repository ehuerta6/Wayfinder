declare const Spicetify: any;

interface Window {
  Spicetify?: any;
  Wayfinder?: any;
  ui?: any;
  sort?: any;
  _playlists?: any;
}

declare module "node:fs" {
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function writeFileSync(path: string, data: string): void;
}

declare const process: {
  argv: string[];
  exitCode?: number;
  cwd(): string;
};

declare const Buffer: {
  byteLength(str: string): number;
};
