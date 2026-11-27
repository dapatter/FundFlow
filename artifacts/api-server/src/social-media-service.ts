import { TwitterApi } from 'twitter-api-v2';
import type { SocialMediaPost } from '@workspace/db';

interface PostResult {
  success: boolean;
  postId?: string;
  error?: string;
}

interface SocialMediaConfig {
  twitter?: {
    appKey: string;
    appSecret: string;
    accessToken: string;
    accessSecret: string;
  };
  facebook?: {
    pageId: string;
    pageAccessToken: string;
  };
  linkedin?: {
    accessToken: string;
    personUrn: string;
  };
}

class SocialMediaService {
  private config: SocialMediaConfig;

  constructor() {
    this.config = {
      twitter: process.env.TWITTER_CONSUMER_KEY ? {
        appKey: process.env.TWITTER_CONSUMER_KEY,
        appSecret: process.env.TWITTER_CONSUMER_SECRET || '',
        accessToken: process.env.TWITTER_ACCESS_TOKEN || '',
        accessSecret: process.env.TWITTER_ACCESS_TOKEN_SECRET || '',
      } : undefined,
      facebook: process.env.FACEBOOK_PAGE_ID ? {
        pageId: process.env.FACEBOOK_PAGE_ID,
        pageAccessToken: process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '',
      } : undefined,
      linkedin: process.env.LINKEDIN_ACCESS_TOKEN ? {
        accessToken: process.env.LINKEDIN_ACCESS_TOKEN,
        personUrn: process.env.LINKEDIN_PERSON_URN || '',
      } : undefined,
    };
  }

  async postToTwitter(content: string, mediaUrls?: string[]): Promise<PostResult> {
    try {
      // ALWAYS load Twitter config from storage first (allows admin updates), fallback to env vars
      const { storage } = await import('./storage');
      const consumerKey = await storage.getSetting('twitter_consumer_key') || process.env.TWITTER_CONSUMER_KEY;
      const consumerSecret = await storage.getSetting('twitter_consumer_secret') || process.env.TWITTER_CONSUMER_SECRET;
      const accessToken = await storage.getSetting('twitter_access_token') || process.env.TWITTER_ACCESS_TOKEN;
      const accessSecret = await storage.getSetting('twitter_access_token_secret') || process.env.TWITTER_ACCESS_TOKEN_SECRET;
      
      if (!consumerKey || !consumerSecret || !accessToken || !accessSecret) {
        return {
          success: false,
          error: 'Twitter credentials not configured. Set TWITTER_CONSUMER_KEY, TWITTER_CONSUMER_SECRET, TWITTER_ACCESS_TOKEN, and TWITTER_ACCESS_TOKEN_SECRET in secrets or connect via admin panel.',
        };
      }
      
      const twitterConfig = { appKey: consumerKey, appSecret: consumerSecret, accessToken, accessSecret };

      // Enforce Twitter's 280-character limit
      const TWITTER_MAX_LENGTH = 280;
      if (content.length > TWITTER_MAX_LENGTH) {
        return {
          success: false,
          error: `Content exceeds Twitter's ${TWITTER_MAX_LENGTH} character limit (current: ${content.length} characters). Please shorten your post.`,
        };
      }

      const client = new TwitterApi({
        appKey: twitterConfig.appKey,
        appSecret: twitterConfig.appSecret,
        accessToken: twitterConfig.accessToken,
        accessSecret: twitterConfig.accessSecret,
      });

      let mediaIds: string[] = [];

      // Upload media if provided
      if (mediaUrls && mediaUrls.length > 0) {
        for (const mediaUrl of mediaUrls) {
          try {
            // Fetch image from URL
            const imageResponse = await fetch(mediaUrl);
            if (!imageResponse.ok) {
              console.error(`Failed to fetch image from ${mediaUrl}`);
              continue;
            }
            
            const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
            
            // Upload to Twitter
            const mediaId = await client.v1.uploadMedia(imageBuffer, { 
              mimeType: imageResponse.headers.get('content-type') || 'image/jpeg' 
            });
            mediaIds.push(mediaId);
          } catch (error) {
            console.error('Error uploading media to Twitter:', error);
          }
        }
      }

      // Post tweet with or without media
      const tweetParams: any = { text: content };
      if (mediaIds.length > 0) {
        tweetParams.media = { media_ids: mediaIds };
      }

      const tweet = await client.v2.tweet(tweetParams);
      
      return {
        success: true,
        postId: tweet.data.id,
      };
    } catch (error: any) {
      console.error('Twitter posting error:', error);
      return {
        success: false,
        error: error.message || 'Failed to post to Twitter',
      };
    }
  }

  async postToFacebook(content: string, mediaUrls?: string[]): Promise<PostResult> {
    try {
      // Load Facebook config from oauth_connections table first, fallback to app_settings, then environment variables
      let facebookConfig = this.config.facebook;
      
      if (!facebookConfig) {
        const { storage } = await import('./storage');
        const { decryptToken } = await import('./crypto');
        
        // Try oauth_connections table first
        const connection = await storage.getOAuthConnectionByProvider('facebook-social');
        if (connection && connection.accessTokenEncrypted && connection.accountId) {
          // DECRYPT the token before using it
          const decryptedToken = decryptToken(connection.accessTokenEncrypted);
          facebookConfig = { 
            pageId: connection.accountId, 
            pageAccessToken: decryptedToken 
          };
        } else {
          // Fallback to app_settings (legacy)
          const pageId = await storage.getSetting('facebook_page_id');
          const pageAccessToken = await storage.getSetting('facebook_page_access_token');
          
          if (pageId && pageAccessToken) {
            facebookConfig = { pageId, pageAccessToken };
          }
        }
      }
      
      if (!facebookConfig) {
        return {
          success: false,
          error: 'Facebook not connected. Please connect Facebook via OAuth in the admin panel.',
        };
      }

      // If we have media URLs, use the photos endpoint instead of feed
      if (mediaUrls && mediaUrls.length > 0) {
        const url = `https://graph.facebook.com/v22.0/${facebookConfig.pageId}/photos`;
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            url: mediaUrls[0], // Use first image
            caption: content,
            access_token: facebookConfig.pageAccessToken,
          }),
        });

        const data = await response.json() as any;

        if (!response.ok || data.error) {
          return {
            success: false,
            error: data.error?.message || 'Failed to post photo to Facebook',
          };
        }

        return {
          success: true,
          postId: data.id || data.post_id,
        };
      }

      // Text-only post
      const url = `https://graph.facebook.com/v22.0/${facebookConfig.pageId}/feed`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: content,
          access_token: facebookConfig.pageAccessToken,
        }),
      });

      const data = await response.json() as any;

      if (!response.ok || data.error) {
        return {
          success: false,
          error: data.error?.message || 'Failed to post to Facebook',
        };
      }

      return {
        success: true,
        postId: data.id,
      };
    } catch (error: any) {
      console.error('Facebook posting error:', error);
      return {
        success: false,
        error: error.message || 'Failed to post to Facebook',
      };
    }
  }

  async postToLinkedIn(content: string, mediaUrls?: string[]): Promise<PostResult> {
    try {
      // Load LinkedIn config from oauth_connections table first, fallback to environment variables
      let linkedinConfig = this.config.linkedin;
      
      if (!linkedinConfig) {
        const { storage } = await import('./storage');
        const { decryptToken } = await import('./crypto');
        const connection = await storage.getOAuthConnectionByProvider('linkedin-social');
        
        if (connection && connection.accessTokenEncrypted && connection.accountId) {
          // DECRYPT the token before using it
          const decryptedToken = decryptToken(connection.accessTokenEncrypted);
          console.log('[LinkedIn Post] Token decrypted, length:', decryptedToken.length);
          console.log('[LinkedIn Post] Token preview:', decryptedToken.substring(0, 10) + '...' + decryptedToken.substring(decryptedToken.length - 10));
          console.log('[LinkedIn Post] Person URN:', connection.accountId);
          linkedinConfig = { 
            accessToken: decryptedToken, 
            personUrn: connection.accountId 
          };
        }
      }
      
      if (!linkedinConfig) {
        return {
          success: false,
          error: 'LinkedIn not connected. Please connect LinkedIn via OAuth in the admin panel.',
        };
      }

      const url = 'https://api.linkedin.com/v2/ugcPosts';
      
      let shareMediaCategory = 'NONE';
      let media: any = undefined;

      // If we have media URLs, register the image first
      if (mediaUrls && mediaUrls.length > 0) {
        try {
          // Register upload for the image
          const registerUrl = 'https://api.linkedin.com/v2/assets?action=registerUpload';
          const registerPayload = {
            registerUploadRequest: {
              recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
              owner: linkedinConfig.personUrn,
              serviceRelationships: [{
                relationshipType: 'OWNER',
                identifier: 'urn:li:userGeneratedContent',
              }],
            },
          };

          const registerResponse = await fetch(registerUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${linkedinConfig.accessToken}`,
              'Content-Type': 'application/json',
              'X-Restli-Protocol-Version': '2.0.0',
              'LinkedIn-Version': '202210',
            },
            body: JSON.stringify(registerPayload),
          });

          if (registerResponse.ok) {
            interface LinkedInRegisterUploadResponse {
              value: {
                uploadMechanism: {
                  'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest': { uploadUrl: string };
                };
                asset: string;
              };
            }
            const registerData = await registerResponse.json() as LinkedInRegisterUploadResponse;
            const uploadUrl = registerData.value.uploadMechanism['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'].uploadUrl;
            const asset = registerData.value.asset;

            // Fetch the image
            const imageResponse = await fetch(mediaUrls[0]);
            const imageBuffer = await imageResponse.arrayBuffer();

            // Upload the image
            const uploadResponse = await fetch(uploadUrl, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${linkedinConfig.accessToken}`,
              },
              body: imageBuffer,
            });

            if (uploadResponse.ok) {
              shareMediaCategory = 'IMAGE';
              media = [{
                status: 'READY',
                description: {
                  text: content.substring(0, 100), // Use first 100 chars as description
                },
                media: asset,
                title: {
                  text: 'Image',
                },
              }];
            }
          }
        } catch (error) {
          console.error('LinkedIn media upload error:', error);
          // Continue with text-only post
        }
      }

      const payload: any = {
        author: linkedinConfig.personUrn,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: {
              text: content,
            },
            shareMediaCategory,
          },
        },
        visibility: {
          'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
        },
      };

      // Add media if we successfully uploaded it
      if (media) {
        payload.specificContent['com.linkedin.ugc.ShareContent'].media = media;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${linkedinConfig.accessToken}`,
          'X-Restli-Protocol-Version': '2.0.0',
          'LinkedIn-Version': '202210',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      console.log('[LinkedIn Post] Response status:', response.status);
      const responseText = await response.text();
      console.log('[LinkedIn Post] Response body:', responseText);
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        data = { message: responseText };
      }

      if (!response.ok) {
        console.error('[LinkedIn Post] API Error:', JSON.stringify(data, null, 2));
        return {
          success: false,
          error: data.message || data.error || 'Failed to post to LinkedIn',
        };
      }

      return {
        success: true,
        postId: data.id || 'posted',
      };
    } catch (error: any) {
      console.error('LinkedIn posting error:', error);
      return {
        success: false,
        error: error.message || 'Failed to post to LinkedIn',
      };
    }
  }

  async schedulePostToFacebook(content: string, scheduledTime: Date): Promise<PostResult> {
    try {
      if (!this.config.facebook) {
        return {
          success: false,
          error: 'Facebook credentials not configured.',
        };
      }

      const url = `https://graph.facebook.com/v22.0/${this.config.facebook.pageId}/feed`;
      const scheduledTimestamp = Math.floor(scheduledTime.getTime() / 1000);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: content,
          published: false,
          scheduled_publish_time: scheduledTimestamp,
          access_token: this.config.facebook.pageAccessToken,
        }),
      });

      const data = await response.json() as any;

      if (!response.ok || data.error) {
        return {
          success: false,
          error: data.error?.message || 'Failed to schedule Facebook post',
        };
      }

      return {
        success: true,
        postId: data.id,
      };
    } catch (error: any) {
      console.error('Facebook scheduling error:', error);
      return {
        success: false,
        error: error.message || 'Failed to schedule Facebook post',
      };
    }
  }

  async postToMultiplePlatforms(
    content: string, 
    platforms: string[], 
    mediaUrls?: string[]
  ): Promise<{
    twitter?: PostResult;
    facebook?: PostResult;
    linkedin?: PostResult;
  }> {
    const results: any = {};

    const promises = platforms.map(async (platform) => {
      switch (platform) {
        case 'twitter':
          results.twitter = await this.postToTwitter(content, mediaUrls);
          break;
        case 'facebook':
          results.facebook = await this.postToFacebook(content, mediaUrls);
          break;
        case 'linkedin':
          results.linkedin = await this.postToLinkedIn(content, mediaUrls);
          break;
      }
    });

    await Promise.all(promises);
    return results;
  }

  getConfiguredPlatforms(): string[] {
    const platforms: string[] = [];
    if (this.config.twitter) platforms.push('twitter');
    if (this.config.facebook) platforms.push('facebook');
    if (this.config.linkedin) platforms.push('linkedin');
    return platforms;
  }

  async getPlatformStatus(): Promise<{
    twitter: boolean;
    facebook: boolean;
    linkedin: boolean;
  }> {
    const { storage } = await import('./storage');
    
    // Check Twitter from storage (credentials set in admin) or env vars
    const twitterConsumerKey = await storage.getSetting('twitter_consumer_key') || process.env.TWITTER_CONSUMER_KEY;
    const twitterConsumerSecret = await storage.getSetting('twitter_consumer_secret') || process.env.TWITTER_CONSUMER_SECRET;
    const twitterAccessToken = await storage.getSetting('twitter_access_token') || process.env.TWITTER_ACCESS_TOKEN;
    const twitterAccessSecret = await storage.getSetting('twitter_access_token_secret') || process.env.TWITTER_ACCESS_TOKEN_SECRET;
    const twitterConnected = !!(twitterConsumerKey && twitterConsumerSecret && twitterAccessToken && twitterAccessSecret);
    
    // Check Facebook and LinkedIn from OAuth connections table
    const oauthConnections = await storage.getAllOAuthConnections();
    const facebookConnected = oauthConnections.some(conn => conn.provider === 'facebook-social');
    const linkedinConnected = oauthConnections.some(conn => conn.provider === 'linkedin-social');
    
    return {
      twitter: twitterConnected,
      facebook: facebookConnected,
      linkedin: linkedinConnected,
    };
  }
}

export const socialMediaService = new SocialMediaService();
