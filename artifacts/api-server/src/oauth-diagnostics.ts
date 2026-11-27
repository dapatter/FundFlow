/**
 * OAuth Diagnostics Service
 * Checks OAuth configuration and provides clear setup instructions
 */

interface OAuthDiagnostics {
  provider: string;
  configured: boolean;
  issues: string[];
  setupInstructions: string[];
  credentials: {
    clientId: boolean;
    clientSecret: boolean;
    redirectUri: string;
  };
}

export async function runOAuthDiagnostics(): Promise<{
  google: OAuthDiagnostics;
  facebook: OAuthDiagnostics;
  linkedin: OAuthDiagnostics;
  summary: {
    totalProviders: number;
    configured: number;
    broken: number;
  };
}> {
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const facebookAppId = process.env.FACEBOOK_APP_ID?.trim();
  const facebookAppSecret = process.env.FACEBOOK_APP_SECRET?.trim();
  const linkedinClientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const linkedinClientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();

  // Get base URL from environment with proper scheme
  let baseUrl: string;
  const replitDomain = process.env.REPLIT_DOMAINS?.split(',')[0];
  
  if (replitDomain) {
    // REPLIT_DOMAINS typically doesn't include scheme, so prepend https://
    // But check to avoid double-prefixing
    if (replitDomain.startsWith('http://') || replitDomain.startsWith('https://')) {
      baseUrl = replitDomain;
    } else {
      baseUrl = `https://${replitDomain}`;
    }
  } else {
    // Local development
    baseUrl = `http://localhost:${process.env.PORT || 5000}`;
  }

  const google: OAuthDiagnostics = {
    provider: 'Google Analytics & Ads',
    configured: !!(googleClientId && googleClientSecret),
    issues: [],
    setupInstructions: [],
    credentials: {
      clientId: !!googleClientId,
      clientSecret: !!googleClientSecret,
      redirectUri: `${baseUrl}/api/oauth/google/callback`,
    },
  };

  if (!googleClientId) {
    google.issues.push('Missing GOOGLE_CLIENT_ID secret');
    google.setupInstructions.push('Add GOOGLE_CLIENT_ID to Replit Secrets (from Google Cloud Console → APIs & Services → Credentials)');
  }
  if (!googleClientSecret) {
    google.issues.push('Missing GOOGLE_CLIENT_SECRET secret');
    google.setupInstructions.push('Add GOOGLE_CLIENT_SECRET to Replit Secrets (from Google Cloud Console → APIs & Services → Credentials)');
  }
  if (googleClientId && googleClientSecret) {
    google.setupInstructions.push(`Add this redirect URI to Google Cloud Console: ${google.credentials.redirectUri}`);
    google.setupInstructions.push('Required scopes: Google Analytics API, Google Ads API');
  }

  const facebook: OAuthDiagnostics = {
    provider: 'Facebook Ads & Pixel',
    configured: !!(facebookAppId && facebookAppSecret),
    issues: [],
    setupInstructions: [],
    credentials: {
      clientId: !!facebookAppId,
      clientSecret: !!facebookAppSecret,
      redirectUri: `${baseUrl}/api/oauth/facebook/callback`,
    },
  };

  if (!facebookAppId) {
    facebook.issues.push('Missing FACEBOOK_APP_ID secret');
    facebook.setupInstructions.push('Add FACEBOOK_APP_ID to Replit Secrets (from Facebook Developer Console → Your App → Settings → Basic)');
  } else if (!/^\d{15,16}$/.test(facebookAppId)) {
    facebook.issues.push('Invalid FACEBOOK_APP_ID format (should be 15-16 digits)');
    facebook.setupInstructions.push('Check your Facebook App ID - it should be a 15-16 digit number with no spaces');
  }
  if (!facebookAppSecret) {
    facebook.issues.push('Missing FACEBOOK_APP_SECRET secret');
    facebook.setupInstructions.push('Add FACEBOOK_APP_SECRET to Replit Secrets (from Facebook Developer Console → Your App → Settings → Basic)');
  }
  if (facebookAppId && facebookAppSecret) {
    facebook.setupInstructions.push(`Add this redirect URI to Facebook App → Facebook Login → Settings → Valid OAuth Redirect URIs: ${facebook.credentials.redirectUri}`);
    facebook.setupInstructions.push('Make sure Facebook Login product is added to your app');
  }

  const linkedin: OAuthDiagnostics = {
    provider: 'LinkedIn Ads',
    configured: !!(linkedinClientId && linkedinClientSecret),
    issues: [],
    setupInstructions: [],
    credentials: {
      clientId: !!linkedinClientId,
      clientSecret: !!linkedinClientSecret,
      redirectUri: `${baseUrl}/api/oauth/linkedin/callback`,
    },
  };

  if (!linkedinClientId) {
    linkedin.issues.push('Missing LINKEDIN_CLIENT_ID secret');
    linkedin.setupInstructions.push('Add LINKEDIN_CLIENT_ID to Replit Secrets (from LinkedIn Developer Portal → Your App → Auth)');
  }
  if (!linkedinClientSecret) {
    linkedin.issues.push('Missing LINKEDIN_CLIENT_SECRET secret');
    linkedin.setupInstructions.push('Add LINKEDIN_CLIENT_SECRET to Replit Secrets (from LinkedIn Developer Portal → Your App → Auth)');
  }
  if (linkedinClientId && linkedinClientSecret) {
    linkedin.setupInstructions.push(`Add this redirect URI to LinkedIn App → Auth → Authorized redirect URLs: ${linkedin.credentials.redirectUri}`);
    linkedin.setupInstructions.push('Required OAuth scopes: r_ads, r_ads_reporting, rw_ads');
    
    const accountId = process.env.LINKEDIN_ADS_ACCOUNT_ID;
    if (!accountId) {
      linkedin.issues.push('Missing LINKEDIN_ADS_ACCOUNT_ID (required for analytics)');
      linkedin.setupInstructions.push('Add LINKEDIN_ADS_ACCOUNT_ID to Replit Secrets (numeric account ID from Campaign Manager URL)');
    }
  }

  const configured = [google, facebook, linkedin].filter(p => p.configured).length;
  const broken = [google, facebook, linkedin].filter(p => !p.configured).length;

  return {
    google,
    facebook,
    linkedin,
    summary: {
      totalProviders: 3,
      configured,
      broken,
    },
  };
}
