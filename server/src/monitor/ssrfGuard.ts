import dns from 'node:dns/promises';
import net from 'node:net';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

function isLocalDevAllowed(): boolean {
  return process.env.NODE_ENV !== 'production' && (process.env.ALLOW_LOCAL_IN_DEV ?? String(env.ALLOW_LOCAL_IN_DEV)) === 'true';
}

function ipv4ToInt(ip: string): number {
  return ip
    .split('.')
    .reduce((acc, octet) => ((acc << 8) | Number.parseInt(octet, 10)) >>> 0, 0);
}

function isBlockedIPv4(ip: string): { blocked: boolean; isLoopback: boolean; reason?: string } {
  if (net.isIPv4(ip) === false) {
    return { blocked: true, isLoopback: false, reason: 'Invalid IPv4 address' };
  }

  const n = ipv4ToInt(ip);
  const first = (n >>> 24) & 0xff;
  const second = (n >>> 16) & 0xff;

  // 127.0.0.0/8 - Loopback
  if (first === 127) {
    return {
      blocked: !isLocalDevAllowed(),
      isLoopback: true,
      reason: 'Loopback address is disabled in this environment',
    };
  }

  // 0.0.0.0/8 - "This" network
  if (first === 0) {
    return { blocked: true, isLoopback: false, reason: 'Unspecified 0.0.0.0/8 network is blocked' };
  }

  // 169.254.0.0/16 - Link-local & Cloud Metadata (169.254.169.254)
  if (first === 169 && second === 254) {
    return { blocked: true, isLoopback: false, reason: 'Link-local / cloud metadata IP is blocked' };
  }

  // 10.0.0.0/8 - Private RFC1918
  if (first === 10) {
    return { blocked: true, isLoopback: false, reason: 'Private 10.0.0.0/8 range is blocked' };
  }

  // 172.16.0.0/12 - Private RFC1918
  if (first === 172 && second >= 16 && second <= 31) {
    return { blocked: true, isLoopback: false, reason: 'Private 172.16.0.0/12 range is blocked' };
  }

  // 192.168.0.0/16 - Private RFC1918
  if (first === 192 && second === 168) {
    return { blocked: true, isLoopback: false, reason: 'Private 192.168.0.0/16 range is blocked' };
  }

  // 100.64.0.0/10 - Carrier-Grade NAT
  if (first === 100 && second >= 64 && second <= 127) {
    return { blocked: true, isLoopback: false, reason: 'CGNAT 100.64.0.0/10 range is blocked' };
  }

  // 224.0.0.0/4 - Multicast & 240.0.0.0/4 - Reserved
  if (first >= 224) {
    return { blocked: true, isLoopback: false, reason: 'Multicast or reserved IP range is blocked' };
  }

  return { blocked: false, isLoopback: false };
}

function extractMappedIPv4(rawIp: string): string | null {
  const ip = rawIp.toLowerCase();
  if (!ip.startsWith('::ffff:')) return null;
  const suffix = ip.slice(7);
  if (net.isIPv4(suffix)) return suffix;

  // Hex form e.g. ::ffff:a9fe:a9fe or ::ffff:7f00:1
  const hexParts = suffix.split(':');
  if (hexParts.length === 2) {
    const hi = Number.parseInt(hexParts[0], 16);
    const lo = Number.parseInt(hexParts[1], 16);
    if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
      return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
    }
  }
  return null;
}

export function isBlockedIpAddress(rawIp: string): { blocked: boolean; reason?: string } {
  const cleaned = rawIp.replace(/^\[|\]$/g, '').split('%')[0].toLowerCase();

  if (net.isIPv4(cleaned)) {
    const res = isBlockedIPv4(cleaned);
    return { blocked: res.blocked, reason: res.reason };
  }

  if (net.isIPv6(cleaned)) {
    const mapped = extractMappedIPv4(cleaned);
    if (mapped) {
      const res = isBlockedIPv4(mapped);
      return { blocked: res.blocked, reason: res.reason };
    }

    if (cleaned === '::1') {
      if (isLocalDevAllowed()) return { blocked: false };
      return { blocked: true, reason: 'IPv6 loopback ::1 is blocked in this environment' };
    }

    if (cleaned === '::') {
      return { blocked: true, reason: 'Unspecified IPv6 :: address is blocked' };
    }

    // fc00::/7 Unique local IPv6 (fc00..fdff)
    if (cleaned.startsWith('fc') || cleaned.startsWith('fd')) {
      return { blocked: true, reason: 'Private IPv6 ULA range is blocked' };
    }

    // fe80::/10 Link-local IPv6
    if (/^fe[89ab][0-9a-f]:/.test(cleaned) || cleaned.startsWith('fe80')) {
      return { blocked: true, reason: 'Link-local IPv6 range is blocked' };
    }

    // ff00::/8 Multicast IPv6
    if (cleaned.startsWith('ff')) {
      return { blocked: true, reason: 'Multicast IPv6 range is blocked' };
    }

    return { blocked: false };
  }

  return { blocked: true, reason: 'Unrecognized IP format' };
}

export async function assertSafeTargetUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppError('Invalid target URL format', 400, 'INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError('Only HTTP and HTTPS protocols are permitted', 400, 'SSRF_BLOCKED');
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname) {
    throw new AppError('URL hostname is missing', 400, 'INVALID_URL');
  }

  // Explicitly block metadata hostnames
  if (
    hostname === 'metadata.google.internal' ||
    hostname === 'metadata' ||
    hostname.endsWith('.internal')
  ) {
    throw new AppError('Internal metadata hostnames are blocked', 400, 'SSRF_BLOCKED');
  }

  // Check localhost hostname
  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    if (!isLocalDevAllowed()) {
      throw new AppError('Localhost monitoring is disabled in this environment', 400, 'SSRF_BLOCKED');
    }
    return parsed;
  }

  // Literal IP check
  if (net.isIP(hostname)) {
    const check = isBlockedIpAddress(hostname);
    if (check.blocked) {
      throw new AppError(check.reason ?? 'Target IP address is blocked by SSRF guard', 400, 'SSRF_BLOCKED');
    }
    return parsed;
  }

  // DNS resolution check for non-literal hostnames
  try {
    const records = await dns.lookup(hostname, { all: true, verbatim: true });
    for (const rec of records) {
      const check = isBlockedIpAddress(rec.address);
      if (check.blocked) {
        throw new AppError(
          `Hostname resolves to blocked IP (${check.reason ?? 'private range'})`,
          400,
          'SSRF_BLOCKED'
        );
      }
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    // Allow creation if offline / unresolvable at config time; healthChecker will surface network error cleanly
  }

  return parsed;
}
