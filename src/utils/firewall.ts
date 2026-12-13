export type FirewallPurpose = 'certificate-send' | 'quiz-generate';

/**
 * Requests a short-lived AES-256-GCM encrypted firewall ticket bound to
 * the caller's session/purpose before hitting protected backend APIs.
 */
export async function fetchFirewallTicket(
  purpose: FirewallPurpose
): Promise<string | null> {
  const response = await fetch(
    `/api/firewall/token?purpose=${encodeURIComponent(purpose)}`,
    {
      method: 'GET',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
      },
    }
  );

  const rawText = await response.text();
  let data: { ticket?: string; error?: string } = {};
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(
      `Security handshake returned an unexpected response (${response.status}).`
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error || `Security check blocked request (${response.status}).`
    );
  }

  return typeof data.ticket === 'string' && data.ticket.length > 0
    ? data.ticket
    : null;
}
