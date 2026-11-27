import type { IStorage } from './storage';
import { eq } from "drizzle-orm";

interface SurfeEnrichmentRequest {
  include: {
    email: boolean;
    mobile: boolean;
  };
  people: Array<{
    companyDomain?: string;
    companyName?: string;
    externalID?: string;
    firstName?: string;
    lastName?: string;
    linkedinUrl?: string;
  }>;
}

interface SurfeEnrichmentResponse {
  code: number;
  message: string;
  data?: {
    people: Array<{
      externalID?: string;
      email?: string;
      mobile?: string;
      phone?: string;
      jobTitle?: string;
      companyName?: string;
      linkedinUrl?: string;
      firstName?: string;
      lastName?: string;
    }>;
  };
}

export class SurfeService {
  private apiKey: string;
  private baseUrl = 'https://api.surfe.com';
  private storage: IStorage;

  constructor(storage: IStorage) {
    this.storage = storage;
    this.apiKey = process.env.SURFE_API_KEY || '';
    if (!this.apiKey) {
      console.warn('[Surfe] API key not configured');
    }
  }

  /**
   * Enrich a single contact with Surfe data
   */
  async enrichContact(contactId: string): Promise<void> {
    if (!this.apiKey) {
      throw new Error('Surfe API key not configured');
    }

    const contact = await this.storage.getContactById(contactId);

    if (!contact) {
      throw new Error('Contact not found');
    }

    // Update status to pending
    await this.storage.updateContact(contactId, { 
      surfeEnrichmentStatus: 'pending' 
    });

    try {
      const enrichmentRequest: SurfeEnrichmentRequest = {
        include: {
          email: !contact.email, // Only request email if we don't have one
          mobile: !contact.mobile, // Only request mobile if we don't have one
        },
        people: [{
          externalID: contactId,
          firstName: contact.firstName || undefined,
          lastName: contact.lastName || undefined,
          linkedinUrl: contact.linkedInUrl || undefined,
          companyName: contact.company || undefined,
        }],
      };

      const response = await fetch(`${this.baseUrl}/v2/people/enrich`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(enrichmentRequest),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Surfe API error: ${response.status} - ${errorText}`);
      }

      const result = await response.json() as SurfeEnrichmentResponse;

      if (result.code === 200 && result.data?.people && result.data.people.length > 0) {
        const enrichedData = result.data.people[0];

        // Auto-detect country from enriched phone numbers
        const { autoDetectCountry } = await import('./phone-country-utils');
        const countryInfo = autoDetectCountry({
          existingCountry: contact.country,
          existingCountryCode: contact.countryCode,
          phone: enrichedData.phone || contact.phone,
          mobile: enrichedData.mobile || contact.mobile,
        });

        // Update contact with enriched data
        await this.storage.updateContact(contactId, {
          email: enrichedData.email || contact.email,
          mobile: enrichedData.mobile || contact.mobile,
          phone: enrichedData.phone || contact.phone,
          jobTitle: enrichedData.jobTitle || contact.jobTitle,
          company: enrichedData.companyName || contact.company,
          linkedInUrl: enrichedData.linkedinUrl || contact.linkedInUrl,
          firstName: enrichedData.firstName || contact.firstName,
          lastName: enrichedData.lastName || contact.lastName,
          country: countryInfo?.country || contact.country,
          countryCode: countryInfo?.countryCode || contact.countryCode,
          surfeEnrichedAt: new Date(),
          surfeEnrichmentStatus: 'completed',
        });

        console.log(`[Surfe] Successfully enriched contact ${contactId}${countryInfo ? ` with country: ${countryInfo.country}` : ''}`);
      } else {
        await this.storage.updateContact(contactId, { 
          surfeEnrichmentStatus: 'failed',
          surfeEnrichedAt: new Date(),
        });
        
        console.log(`[Surfe] No enrichment data found for contact ${contactId}`);
      }
    } catch (error) {
      console.error(`[Surfe] Error enriching contact ${contactId}:`, error);
      
      await this.storage.updateContact(contactId, { 
        surfeEnrichmentStatus: 'failed',
        surfeEnrichedAt: new Date(),
      });
      
      throw error;
    }
  }

  /**
   * Enrich multiple contacts in batch
   */
  async enrichContactsBatch(contactIds: string[]): Promise<{ success: number; failed: number }> {
    if (!this.apiKey) {
      throw new Error('Surfe API key not configured');
    }

    const results = {
      success: 0,
      failed: 0,
    };

    // Process in batches of 10 to respect rate limits (10 req/sec)
    const batchSize = 10;
    for (let i = 0; i < contactIds.length; i += batchSize) {
      const batch = contactIds.slice(i, i + batchSize);
      
      // Process batch in parallel
      const promises = batch.map(async (contactId) => {
        try {
          await this.enrichContact(contactId);
          results.success++;
        } catch (error) {
          console.error(`[Surfe] Failed to enrich contact ${contactId}:`, error);
          results.failed++;
        }
      });

      await Promise.all(promises);
      
      // Add a small delay between batches to respect rate limits
      if (i + batchSize < contactIds.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return results;
  }

  /**
   * Check if Surfe is configured
   */
  isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Get Surfe enrichment status for a contact
   */
  async getEnrichmentStatus(contactId: string): Promise<string | null> {
    const contact = await this.storage.getContactById(contactId);
    return contact?.surfeEnrichmentStatus || null;
  }

  /**
   * Import a new lead from Surfe data
   * This can be called from a webhook or when pulling leads from Surfe
   */
  async importLead(leadData: {
    email?: string;
    firstName?: string;
    lastName?: string;
    mobile?: string;
    phone?: string;
    jobTitle?: string;
    companyName?: string;
    linkedinUrl?: string;
  }): Promise<any> {
    if (!leadData.email) {
      throw new Error('Email is required to import a lead');
    }

    // Check if contact already exists
    const existingContact = await this.storage.getContactByEmail(leadData.email);
    
    if (existingContact) {
      // Auto-detect country from lead phone numbers
      const { autoDetectCountry } = await import('./phone-country-utils');
      const countryInfo = autoDetectCountry({
        existingCountry: existingContact.country,
        existingCountryCode: existingContact.countryCode,
        phone: leadData.phone || existingContact.phone,
        mobile: leadData.mobile || existingContact.mobile,
      });

      // Update existing contact with new data from Surfe
      const updatedContact = await this.storage.updateContact(existingContact.id, {
        firstName: leadData.firstName || existingContact.firstName,
        lastName: leadData.lastName || existingContact.lastName,
        mobile: leadData.mobile || existingContact.mobile,
        phone: leadData.phone || existingContact.phone,
        jobTitle: leadData.jobTitle || existingContact.jobTitle,
        company: leadData.companyName || existingContact.company,
        linkedInUrl: leadData.linkedinUrl || existingContact.linkedInUrl,
        country: countryInfo?.country || existingContact.country,
        countryCode: countryInfo?.countryCode || existingContact.countryCode,
        surfeEnrichedAt: new Date(),
        surfeEnrichmentStatus: 'completed',
      });

      console.log(`[Surfe] Updated existing contact ${existingContact.email} with Surfe data${countryInfo ? ` and country: ${countryInfo.country}` : ''}`);
      
      // Sync to Resend
      await this.syncToResend(updatedContact);
      
      return updatedContact;
    } else {
      // Auto-detect country from lead phone numbers
      const { autoDetectCountry } = await import('./phone-country-utils');
      const countryInfo = autoDetectCountry({
        phone: leadData.phone,
        mobile: leadData.mobile,
      });

      // Create new contact from Surfe lead
      const newContact = await this.storage.createContact({
        email: leadData.email,
        firstName: leadData.firstName || '',
        lastName: leadData.lastName || '',
        mobile: leadData.mobile || null,
        phone: leadData.phone || null,
        jobTitle: leadData.jobTitle || null,
        company: leadData.companyName || null,
        linkedInUrl: leadData.linkedinUrl || null,
        country: countryInfo?.country || null,
        countryCode: countryInfo?.countryCode || null,
        surfeEnrichedAt: new Date(),
        surfeEnrichmentStatus: 'completed',
        leadStatus: 'new_lead',
      });

      console.log(`[Surfe] Created new contact ${newContact.email} from Surfe lead${countryInfo ? ` with country: ${countryInfo.country}` : ''}`);
      
      // Sync to Resend
      await this.syncToResend(newContact);
      
      return newContact;
    }
  }

  /**
   * Sync a contact to Resend after import/update
   */
  private async syncToResend(contact: any): Promise<void> {
    try {
      const { ResendSyncService } = await import('./resend-sync-service');
      const resendSync = new ResendSyncService(this.storage as any);
      await resendSync.syncContactToResend(contact);
      console.log(`[Surfe] Synced contact ${contact.email} to Resend`);
    } catch (error) {
      console.error(`[Surfe] Failed to sync contact ${contact.email} to Resend:`, error);
      // Don't throw - we don't want to fail the import if Resend sync fails
    }
  }

  /**
   * Batch import leads from Surfe
   */
  async importLeadsBatch(leads: Array<{
    email?: string;
    firstName?: string;
    lastName?: string;
    mobile?: string;
    phone?: string;
    jobTitle?: string;
    companyName?: string;
    linkedinUrl?: string;
  }>): Promise<{ imported: number; updated: number; failed: number }> {
    const results = {
      imported: 0,
      updated: 0,
      failed: 0,
    };

    for (const lead of leads) {
      try {
        const existingContact = lead.email ? await this.storage.getContactByEmail(lead.email) : null;
        
        await this.importLead(lead);
        
        if (existingContact) {
          results.updated++;
        } else {
          results.imported++;
        }
      } catch (error) {
        console.error(`[Surfe] Failed to import lead:`, error);
        results.failed++;
      }
    }

    return results;
  }

  /**
   * Parse CSV data and import contacts from Surfe export
   */
  async importFromCSV(csvData: string): Promise<{ imported: number; updated: number; failed: number; errors: string[] }> {
    const results = {
      imported: 0,
      updated: 0,
      failed: 0,
      errors: [] as string[],
    };

    try {
      // Parse CSV (simple implementation - assumes first row is headers)
      const lines = csvData.trim().split('\n');
      if (lines.length < 2) {
        throw new Error('CSV must contain at least a header row and one data row');
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      
      // Find column indices
      const emailIdx = headers.findIndex(h => h.includes('email'));
      const firstNameIdx = headers.findIndex(h => h.includes('first') && h.includes('name'));
      const lastNameIdx = headers.findIndex(h => h.includes('last') && h.includes('name'));
      const mobileIdx = headers.findIndex(h => h.includes('mobile') || h.includes('cell'));
      const phoneIdx = headers.findIndex(h => h.includes('phone') && !h.includes('mobile'));
      const jobTitleIdx = headers.findIndex(h => h.includes('job') || h.includes('title'));
      const companyIdx = headers.findIndex(h => h.includes('company'));
      const linkedinIdx = headers.findIndex(h => h.includes('linkedin'));

      if (emailIdx === -1) {
        throw new Error('CSV must contain an email column');
      }

      // Process each row
      for (let i = 1; i < lines.length; i++) {
        try {
          const values = lines[i].split(',').map(v => v.trim());
          
          const leadData = {
            email: emailIdx !== -1 ? values[emailIdx] : undefined,
            firstName: firstNameIdx !== -1 ? values[firstNameIdx] : undefined,
            lastName: lastNameIdx !== -1 ? values[lastNameIdx] : undefined,
            mobile: mobileIdx !== -1 ? values[mobileIdx] : undefined,
            phone: phoneIdx !== -1 ? values[phoneIdx] : undefined,
            jobTitle: jobTitleIdx !== -1 ? values[jobTitleIdx] : undefined,
            companyName: companyIdx !== -1 ? values[companyIdx] : undefined,
            linkedinUrl: linkedinIdx !== -1 ? values[linkedinIdx] : undefined,
          };

          if (!leadData.email) {
            results.failed++;
            results.errors.push(`Row ${i + 1}: Missing email`);
            continue;
          }

          const existingContact = await this.storage.getContactByEmail(leadData.email);
          await this.importLead(leadData);
          
          if (existingContact) {
            results.updated++;
          } else {
            results.imported++;
          }
        } catch (error: any) {
          results.failed++;
          results.errors.push(`Row ${i + 1}: ${error.message}`);
        }
      }
    } catch (error: any) {
      throw new Error(`CSV parse error: ${error.message}`);
    }

    return results;
  }

  /**
   * Parse JSON array and import contacts from Surfe export
   */
  async importFromJSON(jsonData: string): Promise<{ imported: number; updated: number; failed: number; errors: string[] }> {
    const results = {
      imported: 0,
      updated: 0,
      failed: 0,
      errors: [] as string[],
    };

    try {
      const leads = JSON.parse(jsonData);
      
      if (!Array.isArray(leads)) {
        throw new Error('JSON must be an array of contacts');
      }

      for (let i = 0; i < leads.length; i++) {
        try {
          const lead = leads[i];
          
          const leadData = {
            email: lead.email || lead.Email,
            firstName: lead.firstName || lead.first_name || lead['First Name'],
            lastName: lead.lastName || lead.last_name || lead['Last Name'],
            mobile: lead.mobile || lead.mobilePhone || lead.Mobile,
            phone: lead.phone || lead.Phone,
            jobTitle: lead.jobTitle || lead.job_title || lead['Job Title'],
            companyName: lead.companyName || lead.company_name || lead.Company || lead.companyName,
            linkedinUrl: lead.linkedinUrl || lead.linkedin_url || lead.linkedInUrl || lead['LinkedIn URL'],
          };

          if (!leadData.email) {
            results.failed++;
            results.errors.push(`Contact ${i + 1}: Missing email`);
            continue;
          }

          const existingContact = await this.storage.getContactByEmail(leadData.email);
          await this.importLead(leadData);
          
          if (existingContact) {
            results.updated++;
          } else {
            results.imported++;
          }
        } catch (error: any) {
          results.failed++;
          results.errors.push(`Contact ${i + 1}: ${error.message}`);
        }
      }
    } catch (error: any) {
      throw new Error(`JSON parse error: ${error.message}`);
    }

    return results;
  }
}
