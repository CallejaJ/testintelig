/**
 * Puerto de certificación on-chain (arquitectura hexagonal).
 *
 * El paso 4 añadirá un adaptador (p. ej. Ethereum Attestation Service en Base u
 * Optimism) que implemente esta interfaz; el resto de la app no cambia.
 * Esquema previsto: bytes32 commitment, string testVersion, uint64 completedAt,
 * con la wallet de la persona como recipient y el servidor como emisor (paga el gas).
 */
export interface AttestationRequest {
  commitment: `0x${string}`;
  testVersion: string;
  completedAt: number; // segundos Unix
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

/** Adaptador por defecto mientras no exista la certificación (paso 4). */
export class DisabledAttestor implements Attestor {
  readonly enabled = false;
  async attest(): Promise<AttestationReceipt> {
    throw new Error("La certificación on-chain aún no está disponible.");
  }
}
