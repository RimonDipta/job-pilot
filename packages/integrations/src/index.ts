import { settings } from "@jobpilot/config";
export const googleConfig = () => settings.google.parse(process.env);
export const storageConfig = () => settings.storage.parse(process.env);
export interface GoogleAuthorization {
  authorizationUrl(state: string): URL;
}
export interface SheetsClient {
  appendRows(
    range: string,
    rows: readonly (readonly string[])[],
  ): Promise<void>;
}
export interface JobSource<T> {
  readonly id: string;
  discover(signal: AbortSignal): AsyncIterable<T>;
}
export interface FileStorage {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<Uint8Array>;
}
export interface ExternalClient {
  request(path: string, options: RequestInit): Promise<Response>;
}
