import { Resend } from 'resend';
import type { Contact } from '@workspace/db';
import type { DatabaseStorage } from './storage';

interface ResendContact {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  unsubscribed: boolean;
}

interface ResendAudience {
  id: string;
  name: string;
}

export class ResendSyncService {
  private resend: Resend;
  private storage: DatabaseStorage;
  private audienceId: string | null = null;
  private audiencePromise: Promise<string> | null = null;
  private lastApiCall: number = 0;

  constructor(storage: DatabaseStorage) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('RESEND_API_KEY not configured');
    }
    this.resend = new Resend(apiKey);
    this.storage = storage;
  }

  /**
   * Rate limit helper: ensure at least 100ms between API calls
   * Resend supports 10 req/s according to documentation
   */
  private async rateLimitDelay(): Promise<void> {
    const now = Date.now();
    const timeSinceLastCall = now - this.lastApiCall;
    const minDelay = 100; // 100ms = 10 requests/second
    
    if (timeSinceLastCall < minDelay) {
      const waitTime = minDelay - timeSinceLastCall;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.lastApiCall = Date.now();
  }

  /**
   * Get or create the main audience for contact sync (with rate limiting and deduplication)
   */
  async getOrCreateAudience(): Promise<string> {
    // Return cached ID if available
    if (this.audienceId) {
      return this.audienceId;
    }

    // Prevent duplicate simultaneous calls
    if (this.audiencePromise) {
      return this.audiencePromise;
    }

    this.audiencePromise = (async () => {
      try {
        // Rate limit before list call
        await this.rateLimitDelay();
        
        // List existing audiences
        const audiencesResponse = await this.resend.audiences.list();
        
        if (audiencesResponse.error) {
          throw new Error(`Resend API error: ${audiencesResponse.error.message}`);
        }

        const audiences = audiencesResponse.data?.data || [];
        
        // Look for our main audience
        const mainAudience = audiences.find((a: any) => a.name === 'Spartan Capital Management - Investors');
        
        if (mainAudience) {
          this.audienceId = mainAudience.id;
          return mainAudience.id;
        }

        // Rate limit before create call
        await this.rateLimitDelay();

        // Create new audience if it doesn't exist
        const createResponse = await this.resend.audiences.create({
          name: 'Spartan Capital Management - Investors',
        });

        if (createResponse.error) {
          throw new Error(`Failed to create audience: ${createResponse.error.message}`);
        }

        this.audienceId = createResponse.data!.id;
        return createResponse.data!.id;
      } catch (error) {
        console.error('Error getting/creating Resend audience:', error);
        this.audiencePromise = null; // Reset on error so it can retry
        throw error;
      } finally {
        this.audiencePromise = null;
      }
    })();

    return this.audiencePromise;
  }

  /**
   * Sync a single contact to Resend (with rate limiting)
   */
  async syncContactToResend(contact: Contact): Promise<void> {
    try {
      const audienceId = await this.getOrCreateAudience();

      // Skip if unsubscribed or has hard bounce
      if (contact.unsubscribed || contact.bounceStatus === 'hard') {
        console.log(`Skipping sync for ${contact.email} - unsubscribed or hard bounce`);
        return;
      }

      const resendContactData = {
        email: contact.email,
        first_name: contact.firstName || '',
        last_name: contact.lastName || '',
        unsubscribed: contact.unsubscribed || false,
      };

      // Rate limit before API call
      await this.rateLimitDelay();

      if (contact.resendContactId) {
        // Update existing contact
        const updateResponse = await this.resend.contacts.update({
          audienceId,
          id: contact.resendContactId,
          ...resendContactData,
        } as any); // Type assertion needed for Resend SDK
        
        if (updateResponse.error) {
          throw new Error(`Failed to update contact: ${updateResponse.error.message}`);
        }
        console.log(`Updated contact in Resend: ${contact.email}`);
      } else {
        // Create new contact
        const createResponse = await this.resend.contacts.create({
          audienceId,
          ...resendContactData,
        });

        if (createResponse.error) {
          throw new Error(`Failed to create contact: ${createResponse.error.message}`);
        }

        // Update local database with Resend contact ID
        await this.storage.updateContact(contact.id, {
          resendContactId: createResponse.data!.id,
          resendAudienceId: audienceId,
          lastResendSync: new Date(),
        });
        console.log(`Created contact in Resend: ${contact.email}`);
      }

      // Update sync timestamp
      await this.storage.updateContact(contact.id, {
        lastResendSync: new Date(),
      });
    } catch (error: any) {
      console.error(`Error syncing contact ${contact.email} to Resend:`, error);
      
      // Handle specific errors gracefully
      if (error.message?.includes('already exists') || error.message?.includes('duplicate')) {
        console.log(`Contact ${contact.email} already exists in Resend - sync skipped`);
        // Don't throw on duplicates - this is expected behavior
        return;
      }
      
      // Only throw on unexpected errors
      if (!error.message?.includes('Resend API')) {
        throw error;
      }
    }
  }

  /**
   * Remove a contact from Resend (with rate limiting)
   */
  async removeContactFromResend(contact: Contact): Promise<void> {
    try {
      if (!contact.resendContactId || !contact.resendAudienceId) {
        console.log(`Contact ${contact.email} not synced to Resend, skipping removal`);
        return;
      }

      // Rate limit before API call
      await this.rateLimitDelay();

      await this.resend.contacts.remove({
        audienceId: contact.resendAudienceId,
        id: contact.resendContactId,
      });

      console.log(`Removed contact from Resend: ${contact.email}`);
    } catch (error) {
      console.error(`Error removing contact ${contact.email} from Resend:`, error);
      throw error;
    }
  }

  /**
   * Worker function for parallel sync
   */
  private async syncWorker(
    contacts: Contact[],
    workerId: number,
    onProgress: (synced: number, errors: number, skipped: number) => void
  ): Promise<{ synced: number; errors: number; skipped: number }> {
    let synced = 0;
    let errors = 0;
    let skipped = 0;

    for (const contact of contacts) {
      // Skip already synced contacts unless they're stale (>7 days)
      if (contact.resendContactId && contact.lastResendSync) {
        const daysSinceSync = (Date.now() - new Date(contact.lastResendSync).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceSync < 7) {
          skipped++;
          onProgress(synced, errors, skipped);
          continue;
        }
      }

      try {
        await this.syncContactToResend(contact);
        synced++;
        onProgress(synced, errors, skipped);
      } catch (error: any) {
        console.error(`[Worker ${workerId}] Failed to sync ${contact.email}:`, error);
        
        // If rate limit error, wait and retry
        if (error.message?.includes('Too many requests') || error.message?.includes('429')) {
          console.log(`[Worker ${workerId}] Rate limit hit, waiting 3 seconds...`);
          await new Promise(resolve => setTimeout(resolve, 3000));
          try {
            await this.syncContactToResend(contact);
            synced++;
            onProgress(synced, errors, skipped);
          } catch (retryError) {
            errors++;
            onProgress(synced, errors, skipped);
          }
        } else {
          errors++;
          onProgress(synced, errors, skipped);
        }
      }
    }

    return { synced, errors, skipped };
  }

  /**
   * Bulk sync contacts to Resend with PARALLEL WORKERS (8-10x faster)
   * @param onlyOptedIn - Only sync contacts who haven't unsubscribed (default: true)
   * @param skipBounced - Skip contacts with hard bounces (default: true)
   * @param maxContacts - Maximum number of contacts to sync (default: unlimited)
   * @param numWorkers - Number of parallel workers (default: 8)
   */
  async syncAllContacts(
    onlyOptedIn: boolean = true, 
    skipBounced: boolean = true,
    maxContacts?: number,
    numWorkers: number = 8
  ): Promise<{ synced: number; errors: number; skipped: number; filtered: number }> {
    try {
      const allContacts = await this.storage.getAllContacts();
      
      // Filter contacts based on criteria
      let contacts = allContacts.filter(contact => {
        // Skip unsubscribed if onlyOptedIn is true
        if (onlyOptedIn && contact.unsubscribed) {
          return false;
        }
        
        // Skip hard bounces if skipBounced is true
        if (skipBounced && contact.bounceStatus === 'hard') {
          return false;
        }
        
        return true;
      });
      
      const filtered = allContacts.length - contacts.length;
      
      // Limit number of contacts if specified
      if (maxContacts && contacts.length > maxContacts) {
        contacts = contacts.slice(0, maxContacts);
      }

      console.log(`[Resend Sync] Starting PARALLEL bulk sync with ${numWorkers} workers...`);
      console.log(`[Resend Sync] Total contacts in DB: ${allContacts.length}`);
      console.log(`[Resend Sync] Filtered out: ${filtered} (unsubscribed/bounced)`);
      console.log(`[Resend Sync] Will sync: ${contacts.length} contacts`);
      console.log(`[Resend Sync] Estimated time: ${Math.ceil(contacts.length / (numWorkers * 8) / 60)} minutes`);

      // Split contacts into chunks for workers
      const chunkSize = Math.ceil(contacts.length / numWorkers);
      const chunks: Contact[][] = [];
      for (let i = 0; i < contacts.length; i += chunkSize) {
        chunks.push(contacts.slice(i, i + chunkSize));
      }

      // Simple progress logger that runs in background
      const progressInterval = setInterval(() => {
        console.log(`[Resend Sync] Sync in progress... (check worker logs for details)`);
      }, 10000); // Every 10 seconds

      // Run workers in parallel
      const workerPromises = chunks.map((chunk, index) => 
        this.syncWorker(chunk, index + 1, () => {}) // Empty progress callback
      );

      const results = await Promise.all(workerPromises);
      
      // Stop progress interval
      clearInterval(progressInterval);

      // Aggregate results
      const synced = results.reduce((sum, r) => sum + r.synced, 0);
      const errors = results.reduce((sum, r) => sum + r.errors, 0);
      const skipped = results.reduce((sum, r) => sum + r.skipped, 0);

      console.log(`[Resend Sync] Complete: ${synced} synced, ${errors} errors, ${skipped} skipped, ${filtered} filtered out`);
      return { synced, errors, skipped, filtered };
    } catch (error) {
      console.error('Error in bulk sync:', error);
      throw error;
    }
  }

  /**
   * Handle webhook events from Resend (bounces, complaints, delivery failures, unsubscribes)
   */
  async handleWebhookEvent(event: any): Promise<void> {
    const { type, data } = event;

    try {
      // Find contact by email
      const contact = await this.storage.getContactByEmail(data.email);
      if (!contact) {
        console.log(`Contact not found for webhook event: ${data.email}`);
        return;
      }

      switch (type) {
        case 'email.bounced':
          await this.handleBounce(contact, data);
          break;
        case 'email.delivered':
          await this.handleDelivered(contact, data);
          break;
        case 'email.delivery_delayed':
          await this.handleDeliveryDelayed(contact, data);
          break;
        case 'email.complained':
          await this.handleComplaint(contact, data);
          break;
        case 'contact.unsubscribed':
          await this.handleUnsubscribe(contact, data);
          break;
        default:
          console.log(`Unhandled webhook event type: ${type}`);
      }
    } catch (error) {
      console.error(`Error handling webhook event ${type}:`, error);
      throw error;
    }
  }

  private async handleBounce(contact: Contact, data: any): Promise<void> {
    const bounceType = data.bounce_type || 'hard'; // 'soft' or 'hard'
    
    console.log(`Handling ${bounceType} bounce for ${contact.email}`);

    await this.storage.updateContact(contact.id, {
      bounceStatus: bounceType,
      deliveryStatus: 'bounced',
    });

    // If hard bounce, unsubscribe and remove from Resend
    if (bounceType === 'hard') {
      await this.storage.updateContact(contact.id, {
        unsubscribed: true,
      });
      await this.removeContactFromResend(contact);
    }
  }

  private async handleDelivered(contact: Contact, data: any): Promise<void> {
    console.log(`Email delivered successfully to ${contact.email}`);

    await this.storage.updateContact(contact.id, {
      deliveryStatus: 'delivered',
      bounceStatus: 'none',
    });
  }

  private async handleDeliveryDelayed(contact: Contact, data: any): Promise<void> {
    console.log(`Email delivery delayed for ${contact.email}`);

    await this.storage.updateContact(contact.id, {
      bounceStatus: 'soft',
    });
  }

  private async handleComplaint(contact: Contact, data: any): Promise<void> {
    console.log(`Spam complaint received for ${contact.email}`);

    // Auto-unsubscribe on complaint
    await this.storage.updateContact(contact.id, {
      unsubscribed: true,
      deliveryStatus: 'complained',
    });

    // Remove from Resend
    await this.removeContactFromResend(contact);
  }

  private async handleUnsubscribe(contact: Contact, data: any): Promise<void> {
    console.log(`Contact unsubscribed: ${contact.email}`);

    // Mark as unsubscribed in database
    await this.storage.updateContact(contact.id, {
      unsubscribed: true,
    });

    // Remove from all Resend audiences
    await this.removeContactFromResend(contact);
  }

  /**
   * Create a new Resend audience
   */
  async createAudience(name: string): Promise<string> {
    try {
      await this.rateLimitDelay();

      const createResponse = await this.resend.audiences.create({ name });

      if (createResponse.error) {
        throw new Error(`Failed to create audience: ${createResponse.error.message}`);
      }

      console.log(`Created Resend audience: ${name} (ID: ${createResponse.data!.id})`);
      return createResponse.data!.id;
    } catch (error) {
      console.error(`Error creating Resend audience:`, error);
      throw error;
    }
  }

  /**
   * Delete a Resend audience
   */
  async deleteAudience(audienceId: string): Promise<void> {
    try {
      await this.rateLimitDelay();

      await this.resend.audiences.remove(audienceId);
      console.log(`Deleted Resend audience: ${audienceId}`);
    } catch (error) {
      console.error(`Error deleting Resend audience:`, error);
      throw error;
    }
  }

  /**
   * Add a contact to a specific audience
   */
  async addContactToAudience(contact: Contact, audienceId: string): Promise<void> {
    try {
      // Skip if unsubscribed or has hard bounce
      if (contact.unsubscribed || contact.bounceStatus === 'hard') {
        console.log(`Skipping add to audience for ${contact.email} - unsubscribed or hard bounce`);
        return;
      }

      const resendContactData = {
        email: contact.email,
        first_name: contact.firstName || '',
        last_name: contact.lastName || '',
        unsubscribed: contact.unsubscribed || false,
      };

      await this.rateLimitDelay();

      // Create contact in this audience
      const createResponse = await this.resend.contacts.create({
        audienceId,
        ...resendContactData,
      });

      if (createResponse.error) {
        // If already exists, that's fine
        if (createResponse.error.message?.includes('already exists')) {
          console.log(`Contact ${contact.email} already in audience ${audienceId}`);
          return;
        }
        throw new Error(`Failed to add contact to audience: ${createResponse.error.message}`);
      }

      console.log(`Added contact ${contact.email} to audience ${audienceId}`);
    } catch (error: any) {
      console.error(`Error adding contact to audience:`, error);
      
      // Don't throw on "already exists" errors
      if (error.message?.includes('already exists')) {
        return;
      }
      throw error;
    }
  }

  /**
   * Remove a contact from a specific audience
   */
  async removeContactFromAudience(contact: Contact, audienceId: string): Promise<void> {
    try {
      if (!contact.resendContactId) {
        console.log(`Contact ${contact.email} not synced to Resend, skipping removal`);
        return;
      }

      await this.rateLimitDelay();

      await this.resend.contacts.remove({
        audienceId,
        id: contact.resendContactId,
      });

      console.log(`Removed contact ${contact.email} from audience ${audienceId}`);
    } catch (error) {
      console.error(`Error removing contact from audience:`, error);
      throw error;
    }
  }
}
