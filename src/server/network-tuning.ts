import dns from "node:dns";
import net from "node:net";
import tls from "node:tls";

/**
 * Classical TLS 1.3 ECDHE curves without post-quantum X25519MLKEM768.
 * OpenSSL 3.5+/3.6+ (bundled in Node 25+) defaults DEFAULT_ECDH_CURVE to "auto"
 * which advertises X25519MLKEM768, enlarging ClientHello beyond a single TCP
 * packet (>1500B) and causing 10s Undici connect timeouts on macOS TUN proxies.
 */
export const CLASSICAL_ECDH_CURVE = "X25519:P-256:P-384";

let tuned = false;

export function ensureNetworkTuning(): void {
  if (tuned) return;
  tuned = true;
  try {
    dns.setDefaultResultOrder("ipv4first");
  } catch {}
  try {
    if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === "function") {
      net.setDefaultAutoSelectFamilyAttemptTimeout(500);
    }
  } catch {}
  try {
    const current = tls.DEFAULT_ECDH_CURVE;
    if (
      typeof current === "string" &&
      (current === "auto" || /mlkem/i.test(current))
    ) {
      tls.DEFAULT_ECDH_CURVE = CLASSICAL_ECDH_CURVE;
    }
  } catch {}
}

ensureNetworkTuning();
