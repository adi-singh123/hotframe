declare const store: {
  createUser(id: string, data: object): Promise<boolean>;
  get(collection: string, id: string): Promise<Record<string, unknown> | null>;
  list(collection: string): Promise<Record<string, unknown>[]>;
  put(collection: string, id: string, data: object): Promise<void>;
  delete(collection: string, id: string): Promise<void>;
  putMedia(name: string, type: string, bytes: Uint8Array): Promise<void>;
  mediaInfo(name: string): Promise<{ content_type: string; size: number } | null>;
  readMedia(name: string, start: number, length: number): Promise<Uint8Array | null>;
};
export = store;
