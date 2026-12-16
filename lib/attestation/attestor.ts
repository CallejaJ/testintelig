/**
 * On-chain certification port (hexagonal architecture).
 *
 * Step 4 will add an adapter (e.g. Ethereum Attestation Service on Base or Optimism)
 * implementing this interface; the rest of the app does not change.
 * Planned schema: bytes32 commitment, string testVersion, uint64 completedAt, with the
 * person's wallet as recipient and the server as issuer (it pays the gas).
 */
export interface AttestationRequest {
  commitment: `0x${string}`;
  testVersion: string;
  completedAt: number; // Unix seconds
  recipient: `0x${string}`;
}

export interface AttestationReceipt {
  uid: `0x${string}`;
  txHash: `0x${string}`;
  network: string;
}

export interface Attestor {
  readonly enabled: boolean;
  attest(req: AttestationRequest): Promise<AttestationReceipt>;
}

/** Default adapter until certification exists (step 4). */
export class DisabledAttestor implements Attestor {
  readonly enabled = false;
  async attest(): Promise<AttestationReceipt> {
    throw new Error("La certificación on-chain aún no está disponible.");
  }
}
