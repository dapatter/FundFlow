import { Resend } from 'resend';
import type { IStorage } from './storage';
import type { EmailCampaign } from '@workspace/db';

interface BroadcastStats {
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  complained: number;
}

export class ResendBroadcastsService {
  private resend: Resend;
  private storage: IStorage;

  constructor(storage: IStorage) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('RESEND_API_KEY not configured');
    }
    this.resend = new Resend(apiKey);
    this.storage = storage;
  }

  async getOrCreateAudience(): Promise<string> {
    const audiencesResponse = await this.resend.audiences.list();
    
    if (audiencesResponse.error) {
      throw new Error(`Resend API error: ${audiencesResponse.error.message}`);
    }

    const audiences = audiencesResponse.data?.data || [];
    const mainAudience = audiences.find((a: any) => a.name === 'Spartan Capital Management - Investors');
    
    if (mainAudience) {
      return mainAudience.id;
    }

    const createResponse = await this.resend.audiences.create({
      name: 'Spartan Capital Management - Investors',
    });

    if (createResponse.error) {
      throw new Error(`Failed to create audience: ${createResponse.error.message}`);
    }

    return createResponse.data!.id;
  }

  async createBroadcast(campaign: EmailCampaign, customAudienceId?: string): Promise<string> {
    // Use custom audience if provided, otherwise use campaign's audience, or default to main audience
    let audienceId = customAudienceId;
    
    if (!audienceId) {
      if (campaign.audienceId) {
        // Get Resend audience ID from our local audience
        const localAudience = await this.storage.getAudienceById(campaign.audienceId);
        if (localAudience?.resendAudienceId) {
          audienceId = localAudience.resendAudienceId;
        }
      }
      
      // Fall back to default audience if no specific audience provided
      if (!audienceId) {
        audienceId = await this.getOrCreateAudience();
      }
    }

    const from = campaign.fromName 
      ? `${campaign.fromName} <${campaign.fromEmail}>`
      : campaign.fromEmail;

    const broadcastData: any = {
      audienceId,
      from,
      subject: campaign.subject,
      html: campaign.htmlContent,
      name: campaign.name,
    };

    if (campaign.textContent) {
      broadcastData.text = campaign.textContent;
    }

    const response = await this.resend.broadcasts.create(broadcastData);

    if (response.error) {
      throw new Error(`Failed to create broadcast: ${response.error.message}`);
    }

    await this.storage.updateEmailCampaign(campaign.id, {
      resendBroadcastId: response.data!.id,
      resendAudienceId: audienceId,
    });

    return response.data!.id;
  }

  async sendBroadcast(campaignId: string, scheduledAt?: Date, customAudienceId?: string): Promise<void> {
    const campaign = await this.storage.getEmailCampaignById(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    let broadcastId = campaign.resendBroadcastId;

    if (!broadcastId) {
      broadcastId = await this.createBroadcast(campaign, customAudienceId);
    }

    const sendData: any = {
      broadcastId,
    };

    if (scheduledAt) {
      sendData.scheduledAt = scheduledAt.toISOString();
    }

    const response = await this.resend.broadcasts.send(sendData);

    if (response.error) {
      throw new Error(`Failed to send broadcast: ${response.error.message}`);
    }

    await this.storage.updateEmailCampaign(campaignId, {
      status: scheduledAt ? 'scheduled' : 'sending',
      scheduledAt: scheduledAt || null,
      sentAt: scheduledAt ? null : new Date(),
    });
  }

  async getBroadcastStats(broadcastId: string): Promise<BroadcastStats | null> {
    const response = await this.resend.broadcasts.get(broadcastId);

    if (response.error) {
      console.error(`Failed to get broadcast stats: ${response.error.message}`);
      return null;
    }

    const broadcast = response.data;

    return {
      delivered: (broadcast as any).delivered || 0,
      opened: (broadcast as any).opened || 0,
      clicked: (broadcast as any).clicked || 0,
      bounced: (broadcast as any).bounced || 0,
      complained: (broadcast as any).complained || 0,
    };
  }

  async syncCampaignStats(campaignId: string): Promise<void> {
    const campaign = await this.storage.getEmailCampaignById(campaignId);
    if (!campaign?.resendBroadcastId) {
      return;
    }

    const stats = await this.getBroadcastStats(campaign.resendBroadcastId);
    if (!stats) {
      return;
    }

    await this.storage.updateEmailCampaign(campaignId, {
      delivered: stats.delivered,
      opened: stats.opened,
      clicked: stats.clicked,
      bounced: stats.bounced,
      complained: stats.complained,
      lastSyncedAt: new Date(),
    });
  }

  async listBroadcasts(): Promise<any[]> {
    const response = await this.resend.broadcasts.list();

    if (response.error) {
      throw new Error(`Failed to list broadcasts: ${response.error.message}`);
    }

    return response.data?.data || [];
  }

  async deleteBroadcast(broadcastId: string): Promise<void> {
    const response = await this.resend.broadcasts.remove(broadcastId);

    if (response.error) {
      throw new Error(`Failed to delete broadcast: ${response.error.message}`);
    }
  }
}
