/**
 * Which hosts and origins count as "ours": the base domain itself or one of
 * its subdomains. A plain `endsWith(baseDomain)` also matches lookalikes such
 * as "evilikenley.com", so match on a label boundary instead.
 */

/** True for "ikenley.com" and "auth.ikenley.com"; false for "evilikenley.com". */
export const isBaseDomainHost = (hostname: string, baseDomain: string) => {
	const host = hostname.toLowerCase().replace(/\.$/, "");
	const base = baseDomain.toLowerCase();
	return host === base || host.endsWith(`.${base}`);
};

const LOCALHOST_NAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** An http(s) URL on this machine (any port), for local development. Exact
 *  host match, so "localhost.evil.com" doesn't count. */
export const isLocalhostUrl = (value: string) => {
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	return (
		(url.protocol === "http:" || url.protocol === "https:") &&
		LOCALHOST_NAMES.has(url.hostname)
	);
};

/** An https URL on the base domain or a subdomain (any port). */
export const isBaseDomainUrl = (value: string, baseDomain: string) => {
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	return (
		url.protocol === "https:" && isBaseDomainHost(url.hostname, baseDomain)
	);
};
