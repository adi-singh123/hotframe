declare const store: {
  get(collection: string, id: string): Record<string, unknown> | null;
  list(collection: string): Record<string, unknown>[];
  put(collection: string, id: string, data: object): void;
  delete(collection: string, id: string): void;
  putMedia(name: string, type: string, bytes: Uint8Array): void;
  mediaInfo(name: string): { content_type: string; size: number } | null;
  readMedia(name: string, start: number, length: number): Uint8Array | null;
};
export = store;
