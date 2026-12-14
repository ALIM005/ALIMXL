export const CLOUD_FORMAT: "gzip-base64-v1";
export const MAX_UNPACKED_BYTES: number;
export interface PackedCloudData {
  format: "gzip-base64-v1";
  payload: string;
}
export function isPackedCloudData(data: unknown): data is PackedCloudData;
export function packCloudData(data: unknown): Promise<PackedCloudData>;
export function unpackCloudData(data: unknown, maxBytes?: number): Promise<unknown>;
