import crypto from 'crypto';
import { storage } from './storage';
import { encryptToken, decryptToken, isTokenExpired } from './crypto';

export interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  scopes: string[];
}

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  scope?: string;
}

export class OAuthService {
  private config: OAuthConfig;
  private provider: string;

  constructor(provider: string, config: OAuthConfig) {
    this.provider = provider;
    this.config = config;
  }

  /**
   * Generate OAuth authorization URL with state and PKCE
   * @param state - Random state for CSRF protection
   * @param codeVerifier - PKCE code verifier
   * @param redirectUri - Optional override for redirect URI (uses config default if not provided)
   */
  generateAuthUrl(state: string, codeVerifier: string, redirectUri?: string): string {
    const params: Record<string, string> = {
      client_id: this.config.clientId,
      redirect_uri: redirectUri || this.config.redirectUri,
      response_type: 'code',
      scope: this.config.scopes.join(' '),
      state,
    };

    // Only add PKCE for providers that support it (Google, not Facebook)
    if (this.provider === 'google') {
      const codeChallenge = crypto
        .createHash('sha256')
        .update(codeVerifier)
        .digest('base64url');
      
      params.code_challenge = codeChallenge;
      params.code_challenge_method = 'S256';
      params.access_type = 'offline'; // For refresh token
      params.prompt = 'consent'; // Force consent to get refresh token
    }

    return `${this.config.authorizationEndpoint}?${new URLSearchParams(params).toString()}`;
  }

  /**
   * Exchange authorization code for tokens
   * @param code - Authorization code from OAuth provider
   * @param codeVerifier - PKCE code verifier
   * @param redirectUri - Optional override for redirect URI (must match the one used in authorization)
   */
  async exchangeCodeForTokens(code: string, codeVerifier: string, redirectUri?: string): Promise<TokenResponse> {
    const body: Record<string, string> = {
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri || this.config.redirectUri,
    };

    // Only add code_verifier for providers that use PKCE (Google)
    if (this.provider === 'google') {
      body.code_verifier = codeVerifier;
    }

    const response = await fetch(this.config.tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token exchange failed: ${error}`);
    }

    return await response.json() as TokenResponse;
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
    const response = await fetch(this.config.tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token refresh failed: ${error}`);
    }

    return await response.json() as TokenResponse;
  }

  /**
   * Store OAuth tokens securely
   */
  async storeTokens(
    tokenResponse: TokenResponse,
    accountId?: string,
    linkedAdminUser?: string
  ): Promise<void> {
    const encryptedAccessToken = encryptToken(tokenResponse.access_token);
    const encryptedRefreshToken = tokenResponse.refresh_token
      ? encryptToken(tokenResponse.refresh_token)
      : undefined;

    const expiresAt = new Date(Date.now() + tokenResponse.expires_in * 1000);

    // Check if connection exists
    const existing = await storage.getOAuthConnectionByProvider(this.provider);

    if (existing) {
      // Update existing connection
      // IMPORTANT: Only update refresh token if a new one is provided
      // Many OAuth providers (Google, Facebook) don't return refresh_token on refresh
      const updateData: any = {
        accountId,
        scope: tokenResponse.scope || this.config.scopes.join(' '),
        accessTokenEncrypted: encryptedAccessToken,
        expiresAt,
        linkedAdminUser,
      };
      
      // Only update refresh token if we have a new one
      if (encryptedRefreshToken) {
        updateData.refreshTokenEncrypted = encryptedRefreshToken;
      }
      
      await storage.updateOAuthConnection(existing.id, updateData);
    } else {
      // Create new connection
      await storage.createOAuthConnection({
        provider: this.provider,
        accountId,
        scope: tokenResponse.scope || this.config.scopes.join(' '),
        accessTokenEncrypted: encryptedAccessToken,
        refreshTokenEncrypted: encryptedRefreshToken,
        expiresAt,
        linkedAdminUser,
      });
    }
  }

  /**
   * Get valid access token (refresh if needed)
   */
  async getValidAccessToken(): Promise<string | null> {
    const connection = await storage.getOAuthConnectionByProvider(this.provider);

    if (!connection) {
      return null;
    }

    // Check if token is expired
    if (isTokenExpired(connection.expiresAt)) {
      // Try to refresh
      if (!connection.refreshTokenEncrypted) {
        throw new Error('Token expired and no refresh token available');
      }

      const refreshToken = decryptToken(connection.refreshTokenEncrypted);
      const tokenResponse = await this.refreshAccessToken(refreshToken);
      
      // Store new tokens
      await this.storeTokens(
        tokenResponse, 
        connection.accountId || undefined, 
        connection.linkedAdminUser || undefined
      );
      
      return tokenResponse.access_token;
    }

    // Token is still valid
    return decryptToken(connection.accessTokenEncrypted);
  }
}

// PLACEHOLDER redirect URIs - these will be overridden at runtime with request-derived URIs
// Do NOT use these for actual OAuth flows - always pass explicit redirectUri to methods
const PLACEHOLDER_REDIRECT = 'https://placeholder.invalid/callback';

console.log('[OAuth] Service initialized - redirect URIs will be derived from incoming requests');
console.log('[OAuth] Env overrides:', {
  google: process.env.GOOGLE_REDIRECT_URI || 'none',
  facebook: process.env.FACEBOOK_REDIRECT_URI || 'none',
  linkedin: process.env.LINKEDIN_REDIRECT_URI || 'none'
});

// Google OAuth Configuration
export const googleOAuthService = new OAuthService('google', {
  clientId: process.env.GOOGLE_CLIENT_ID || '',
  clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  redirectUri: process.env.GOOGLE_REDIRECT_URI || PLACEHOLDER_REDIRECT,
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  scopes: [
    'https://www.googleapis.com/auth/analytics.readonly',
    'https://www.googleapis.com/auth/adwords',
  ],
});

// Gmail OAuth Configuration (gmail.send scope for sending investor emails)
export const gmailOAuthService = new OAuthService('gmail', {
  clientId: process.env.GOOGLE_CLIENT_ID || '',
  clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  redirectUri: process.env.GOOGLE_REDIRECT_URI
    ? process.env.GOOGLE_REDIRECT_URI.replace('/google/callback', '/gmail/callback')
    : PLACEHOLDER_REDIRECT,
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  scopes: [
    'https://www.googleapis.com/auth/gmail.send',
  ],
});

// Facebook OAuth Configuration  
const facebookAppId = (process.env.FACEBOOK_APP_ID || '').trim();
console.log('[OAuth] Facebook App ID configured:', facebookAppId ? `${facebookAppId.substring(0, 4)}...${facebookAppId.substring(facebookAppId.length - 4)}` : 'NOT SET');
console.log('[OAuth] Facebook App ID length:', facebookAppId.length);
console.log('[OAuth] Facebook App ID is numeric:', /^\d+$/.test(facebookAppId));

export const facebookOAuthService = new OAuthService('facebook', {
  clientId: facebookAppId,
  clientSecret: (process.env.FACEBOOK_APP_SECRET || '').trim(),
  redirectUri: process.env.FACEBOOK_REDIRECT_URI || PLACEHOLDER_REDIRECT,
  authorizationEndpoint: 'https://www.facebook.com/v22.0/dialog/oauth',
  tokenEndpoint: 'https://graph.facebook.com/v22.0/oauth/access_token',
  scopes: ['ads_read', 'ads_management'],
});

// Facebook OAuth for Social Media Posting
export const facebookSocialOAuthService = new OAuthService('facebook-social', {
  clientId: facebookAppId,
  clientSecret: (process.env.FACEBOOK_APP_SECRET || '').trim(),
  redirectUri: process.env.FACEBOOK_REDIRECT_URI || PLACEHOLDER_REDIRECT,
  authorizationEndpoint: 'https://www.facebook.com/v22.0/dialog/oauth',
  tokenEndpoint: 'https://graph.facebook.com/v22.0/oauth/access_token',
  scopes: ['public_profile', 'pages_show_list', 'pages_read_engagement'],
});

// LinkedIn OAuth Configuration
export const linkedInOAuthService = new OAuthService('linkedin', {
  clientId: process.env.LINKEDIN_CLIENT_ID || '',
  clientSecret: process.env.LINKEDIN_CLIENT_SECRET || '',
  redirectUri: process.env.LINKEDIN_REDIRECT_URI || PLACEHOLDER_REDIRECT,
  authorizationEndpoint: 'https://www.linkedin.com/oauth/v2/authorization',
  tokenEndpoint: 'https://www.linkedin.com/oauth/v2/accessToken',
  scopes: ['r_ads', 'r_ads_reporting', 'rw_ads'],
});

// LinkedIn OAuth for Social Media Posting
export const linkedInSocialOAuthService = new OAuthService('linkedin-social', {
  clientId: process.env.LINKEDIN_CLIENT_ID || '',
  clientSecret: process.env.LINKEDIN_CLIENT_SECRET || '',
  redirectUri: PLACEHOLDER_REDIRECT,
  authorizationEndpoint: 'https://www.linkedin.com/oauth/v2/authorization',
  tokenEndpoint: 'https://www.linkedin.com/oauth/v2/accessToken',
  scopes: ['openid', 'profile', 'w_member_social'],
});
