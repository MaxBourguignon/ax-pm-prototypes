/**
 * Mock Wallet data — whether a ticket's pass sits in the fan's phone wallet.
 *
 * Target storage (Destinations spec §5): the status lives on the TICKET, as
 * ticket_params rows wallet_pass_status / wallet_provider / wallet_pass_id /
 * wallet_installed_at. contacts.json carries none of it, so it is derived here,
 * deterministically, from the buyer and the ticket line: about half the
 * contacts use the wallet, and most of their tickets have the pass installed.
 * Same idea as utils/beneficiaries.js — every screen reads the same answer.
 */
export const WALLET_PROVIDER = 'The Wallet Crew';
export const WALLET_STATUSES = ['Installed', 'Not installed', 'Uninstalled'];

const hash = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

/* Wallet fields for one ticket line of a contact, or null for non-ticket lines. */
export function walletFor(contactId, line) {
  if (!line || line.productType !== 'Ticket') return null;
  const usesWallet = hash(`wallet:${contactId}`) % 100 < 55;
  const h = hash(`${contactId}:${line.purchaseId ?? ''}:${line.event ?? ''}:${line.performance ?? line.eventDate ?? ''}`);
  const status = !usesWallet ? 'Not installed'
    : h % 10 < 7 ? 'Installed'
    : h % 10 < 8 ? 'Uninstalled'
    : 'Not installed';
  if (status === 'Not installed') return { walletPassStatus: status };
  // Installed a few days after purchase.
  const bought = new Date(`${line.purchaseDate ?? '2025-01-01'}T00:00:00`);
  const installed = new Date(bought.getTime() + ((h % 6) + 1) * 86400000);
  return {
    walletPassStatus: status,
    walletProvider: WALLET_PROVIDER,
    walletPassId: `${contactId.slice(0, 3).toUpperCase()}-${line.purchaseId ?? '000'}-${h % 97}`,
    walletInstalledAt: installed.toISOString().slice(0, 10),
  };
}

/* The contact with each ticket line carrying its wallet fields. */
export const withWallet = (contact) => ({
  ...contact,
  tickets: (contact.tickets || []).map((t) => ({ ...t, ...(walletFor(contact.id, t) || {}) })),
});
