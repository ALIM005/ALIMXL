export function issueLicense(options: {
  email: string;
  days: number;
  privateJwk: JsonWebKey;
  now?: number;
  id?: string;
  trial?: boolean;
}): Promise<string>;
