export interface AngolaIdentityRecord {
  readonly nif: string | null;
  readonly name: string | null;
  readonly companyName: string | null;
  readonly birthDate: string | null;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly activityStatus: string | null;
  readonly taxpayerType: string | null;
  readonly ownerName: string | null;
  readonly ownerBirthDate: string | null;
  readonly ownerAddress: string | null;
}

export type AngolaIdentityLookupResult =
  | { readonly ok: true; readonly data: AngolaIdentityRecord }
  | { readonly ok: false; readonly message: string };
