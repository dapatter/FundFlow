import "express-session";

declare module "express-session" {
  interface SessionData {
    isAdmin?: boolean;
    clientUserId?: string;
    username?: string;
    oauthState?: string;
    oauthCodeVerifier?: string;
    oauthRedirectUri?: string;
  }
}
