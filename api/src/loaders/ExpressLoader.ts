import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import methodOverride from "method-override";
import morgan from "morgan";
import { isBaseDomainUrl } from "../components/auth/baseDomain.ts";
import { type ConfigOptions, getConfigOptions } from "../config/index.ts";
import dependencyInjectionMiddleware from "../middleware/dependencyInjectionMiddleware.ts";
import exceptionMiddleware from "../middleware/exceptionMiddleware.ts";
import type RouteService from "../routes/RouteService.ts";
import type { Cradle } from "./cradle.ts";
import logger from "./logger.ts";

/** Credentialed CORS for https origins on the base domain or a subdomain.
 *  A suffix regex would also allow lookalikes like "evil" + baseDomain. */
export const getCorsOrigin = (config: ConfigOptions) => {
	const { baseDomain } = config;
	if (!baseDomain) {
		return undefined;
	}

	return (
		origin: string | undefined,
		callback: (err: Error | null, allow?: boolean) => void,
	) => {
		callback(null, origin !== undefined && isBaseDomainUrl(origin, baseDomain));
	};
};

export default class ExpressLoader {
	protected routeService: RouteService;

	constructor({ routeService }: Cradle) {
		this.routeService = routeService;
	}

	public load(app: express.Application) {
		const config = getConfigOptions();
		// Useful if you're behind a reverse proxy (Heroku, Bluemix, AWS ELB, Nginx, etc)
		// It shows the real origin IP in the heroku or Cloudwatch logs
		app.enable("trust proxy");

		// Security against common threats
		app.use(helmet());

		const corsConfig = {
			origin: getCorsOrigin(config),
			credentials: true,
		};
		app.use(cors(corsConfig));

		// "Lets you use HTTP verbs such as PUT or DELETE in places where the client doesn't support it."
		app.use(methodOverride());

		// Transforms the raw string of req.body into json
		app.use(express.json());

		// Add cookies
		app.use(cookieParser());

		// Log HTTP requests
		app.use(
			morgan("combined", {
				stream: {
					// Configure Morgan to use our custom logger with the http severity
					write: (message) => logger.http(message.trim()),
				},
			}),
		);

		// Load API routes
		app.use(config.api.prefix, dependencyInjectionMiddleware);
		app.use(config.api.prefix, this.routeService.registerRoutes());

		/// catch 404 and forward to error handler
		app.use((_req, _res, next) => {
			const err: any = new Error("Not Found");
			err.status = 404;
			next(err);
		});

		/// error handlers
		app.use((err: any, _req: any, res: any, next: any) => {
			/**
			 * Handle 401 thrown by express-jwt library
			 */
			if (err.name === "UnauthorizedError") {
				return res.status(err.status).send({ message: err.message }).end();
			}
			return next(err);
		});
		app.use(exceptionMiddleware);
	}
}
