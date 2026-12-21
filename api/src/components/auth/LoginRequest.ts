import BadRequestException from "../../middleware/BadRequestException.ts";
import type { LoginRequestParams } from "../../types/index.ts";
import { isBaseDomainUrl, isLocalhostUrl } from "./baseDomain.ts";

/**
 * A same-site path: one leading "/", then no "/" or "\" (browsers read
 * "//host" and "/\host" as a different host) and no control characters
 * (browsers strip tabs and newlines, so "/\t/host" becomes "//host").
 */
const isLocalPath = (value: string) =>
	/^\/(?![/\\])/.test(value) &&
	!value.includes("\\") &&
	![...value].some((c) => c.charCodeAt(0) < 0x20 || c.charCodeAt(0) === 0x7f);

type Options = {
	/** Also accept http(s)://localhost URLs. Only for APP_ENV=local, where apps
	 *  run on their own ports rather than on the base domain. */
	allowLocalhost?: boolean;
};

/** Sanitizes LoginRequestParams: `r` is where the user lands after login or
 *  logout, so it must not send them off-site. Accepted: a path on this host,
 *  an https URL on the base domain or a subdomain, and (local dev only) a
 *  localhost URL. */
export default class LoginRequest {
	redirectUrl: string;

	constructor(
		params: LoginRequestParams,
		baseDomain: string | null,
		{ allowLocalhost = false }: Options = {},
	) {
		const { r } = params;

		if (typeof r !== "string" || r === "") {
			throw new BadRequestException("No redirect URL found");
		}

		if (
			isLocalPath(r) ||
			(baseDomain && isBaseDomainUrl(r, baseDomain)) ||
			(allowLocalhost && isLocalhostUrl(r))
		) {
			this.redirectUrl = r;
		} else {
			throw new BadRequestException("Invalid redirect URL");
		}
	}
}
