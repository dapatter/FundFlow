export type CrmSyncOwner = "folk" | "brevo";

let activeOwner: CrmSyncOwner | null = null;

export function tryAcquireCrmSync(owner: CrmSyncOwner): boolean {
  if (activeOwner !== null) return false;
  activeOwner = owner;
  return true;
}

export function releaseCrmSync(owner: CrmSyncOwner): void {
  if (activeOwner === owner) activeOwner = null;
}

export function getActiveCrmSync(): CrmSyncOwner | null {
  return activeOwner;
}