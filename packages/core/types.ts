// Order is priority: when two finds overlap, the earlier type names the result.
export const PRIORITY = [
  'KEY', 'PASSWORD', 'SECRET', 'CARD', 'BANK', 'CRYPTO', 'ID', 'DOB', 'HEALTH', 'SALARY',
  'EMAIL', 'PHONE', 'ADDRESS', 'ORG', 'PERSON', 'USER', 'HOST', 'IP', 'DEVICE', 'VEHICLE', 'TERM',
] as const;

export type Type = (typeof PRIORITY)[number];

export interface Rule {
  type: Type;
  /** A first capture group, when present, marks the part to hide. */
  re: RegExp;
  ok?: (value: string) => boolean;
}

export interface Find { start: number; end: number; type: Type; value: string }

export const LABEL: Record<Type, string> = {
  KEY: 'API key', PASSWORD: 'Password', SECRET: 'Secret', CARD: 'Card', BANK: 'Bank detail', CRYPTO: 'Crypto wallet',
  ID: 'ID number', DOB: 'Date of birth', HEALTH: 'Health detail', SALARY: 'Pay', EMAIL: 'Email', PHONE: 'Phone',
  ADDRESS: 'Address', ORG: 'Company', PERSON: 'Name', USER: 'Username', HOST: 'Internal host', IP: 'IP address',
  DEVICE: 'Device ID', VEHICLE: 'Vehicle', TERM: 'Your word',
};

/** Secrets are masked in lists and never restored unless asked. */
export const isSecret = (type: Type) => type === 'KEY' || type === 'PASSWORD' || type === 'SECRET';
