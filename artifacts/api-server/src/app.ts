import express, { type Express } from "express";
import cors from "cors";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pinoHttp from "pino-http";
import { logger } from "./lib/logger";

const PgSession = connectPgSimple(session);

const app: Express = express();

app.set("trust proxy", true);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(
  session({
    cookie: {
      maxAge: 86400000,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
    store: new PgSession({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: true,
      pruneSessionInterval: 60 * 15,
    }),
    resave: false,
    rolling: true,
    secret: (() => {
      if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
      if (process.env.NODE_ENV === "production") {
        throw new Error("SESSION_SECRET must be set in production");
      }
      return "vtnam-sports-secret-key-change-in-production";
    })(),
    saveUninitialized: false,
  }),
);

app.use((req, res, next) => {
  if (req.path.startsWith("/api/admin") || req.path.startsWith("/api/crm")) {
    res.setHeader(
      "Cache-Control",
      "private, no-store, no-cache, must-revalidate, max-age=0",
    );
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }
  next();
});

export default app;
