import { storage } from './storage';
import { socialMediaService } from './social-media-service';
import type { SocialMediaSchedule } from '@workspace/db';

class SchedulerService {
  private interval: NodeJS.Timeout | null = null;
  private crmSyncInterval: NodeJS.Timeout | null = null;
  private autopilotInterval: NodeJS.Timeout | null = null;
  private isRunning = false;

  private async runAutopilot() {
    try {
      const { runSocialAutopilot } = await import('./social-plan-service');
      await runSocialAutopilot();
    } catch (err) {
      console.error('[Scheduler] Social autopilot failed:', err);
    }
  }

  private async runCrmSync() {
    try {
      const { runFolkSync, isFolkConfigured } = await import('./folk-service');
      if (isFolkConfigured()) {
        const result = await runFolkSync();
        console.log(`[Scheduler] Folk CRM sync in ${result.durationMs}ms: ${result.synced} changed, ${result.unchanged} unchanged, ${result.skipped} skipped, ${result.failed} failed, ${result.total} total`);
        if (!result.success) {
          console.error(`[Scheduler] Folk CRM sync did not complete: ${result.message}`);
          return;
        }
      }
      // After sources are settled, push contacts into per-source Brevo lists
      if (process.env.BREVO_API_KEY) {
        const { runBrevoPush } = await import('./brevo-push-service');
        const push = await runBrevoPush();
        console.log(`[Scheduler] Brevo push in ${push.durationMs}ms: ${push.synced} queued, ${push.skipped} skipped, ${push.failed} failed, ${push.total} total (${push.message})`);
      }
    } catch (err) {
      console.error('[Scheduler] Folk CRM sync failed:', err);
    }
  }

  start() {
    if (this.isRunning) {
      console.log('Scheduler is already running');
      return;
    }

    console.log('Starting social media scheduler...');
    this.isRunning = true;

    // Check every minute for posts that need to be published
    this.interval = setInterval(async () => {
      await this.processScheduledPosts();
      await this.processRecurringSchedules();
    }, 60000); // 60 seconds

    // Daily CRM sync: pull Folk contacts into the central contacts table
    this.crmSyncInterval = setInterval(() => {
      this.runCrmSync();
    }, 24 * 60 * 60 * 1000); // 24 hours

    // Run an initial sync shortly after boot so a fresh deploy doesn't wait a day
    setTimeout(() => this.runCrmSync(), 30_000);

    // Autopilot: top up the social queue when it runs low (hourly check + shortly after boot)
    this.autopilotInterval = setInterval(() => this.runAutopilot(), 60 * 60 * 1000);
    setTimeout(() => this.runAutopilot(), 45_000);

    // Run immediately on start
    this.processScheduledPosts();
    this.processRecurringSchedules();
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
      this.isRunning = false;
      console.log('Social media scheduler stopped');
    }
    if (this.crmSyncInterval) {
      clearInterval(this.crmSyncInterval);
      this.crmSyncInterval = null;
    }
    if (this.autopilotInterval) {
      clearInterval(this.autopilotInterval);
      this.autopilotInterval = null;
    }
  }

  private async processScheduledPosts() {
    try {
      const scheduledPosts = await storage.getScheduledSocialMediaPosts();
      
      for (const post of scheduledPosts) {
        // Atomic claim: skip if another interval tick / server instance got here first.
        const claimed = await storage.claimScheduledSocialMediaPost(post.id);
        if (!claimed) {
          console.log(`Skipping post ${post.id} — already claimed by another worker`);
          continue;
        }
        console.log(`Processing scheduled post: ${post.id}`);

        const platforms = (post.platforms as string[]) || [];
        const results = await socialMediaService.postToMultiplePlatforms(
          post.content,
          platforms,
          post.mediaUrls as string[] | undefined
        );

        // Update post status based on results
        let twitterPostId = post.twitterPostId;
        let facebookPostId = post.facebookPostId;
        let linkedinPostId = post.linkedinPostId;
        let hasError = false;
        let errorMessage = '';

        if (results.twitter) {
          if (results.twitter.success && results.twitter.postId) {
            twitterPostId = results.twitter.postId;
          } else {
            hasError = true;
            errorMessage += `Twitter: ${results.twitter.error}. `;
          }
        }

        if (results.facebook) {
          if (results.facebook.success && results.facebook.postId) {
            facebookPostId = results.facebook.postId;
          } else {
            hasError = true;
            errorMessage += `Facebook: ${results.facebook.error}. `;
          }
        }

        if (results.linkedin) {
          if (results.linkedin.success && results.linkedin.postId) {
            linkedinPostId = results.linkedin.postId;
          } else {
            hasError = true;
            errorMessage += `LinkedIn: ${results.linkedin.error}. `;
          }
        }

        // Update the post
        await storage.updateSocialMediaPost(post.id, {
          status: hasError ? 'failed' : 'posted',
          twitterPostId,
          facebookPostId,
          linkedinPostId,
          errorMessage: hasError ? errorMessage.trim() : null,
          postedAt: new Date(),
        });

        console.log(`Post ${post.id} ${hasError ? 'failed' : 'posted successfully'}`);
      }
    } catch (error) {
      console.error('Error processing scheduled posts:', error);
    }
  }

  private async processRecurringSchedules() {
    try {
      const dueSchedules = await storage.getSchedulesDueForPosting();
      
      for (const schedule of dueSchedules) {
        console.log(`Processing recurring schedule: ${schedule.id}`);
        
        // Create a new post from the schedule
        const platforms = (schedule.platforms as string[]) || [];
        const post = await storage.createSocialMediaPost({
          content: schedule.content,
          mediaUrls: schedule.mediaUrls as any,
          platforms: schedule.platforms as any,
          status: 'draft',
        });

        // Post immediately
        const results = await socialMediaService.postToMultiplePlatforms(
          schedule.content,
          platforms,
          schedule.mediaUrls as string[] | undefined
        );

        // Update post with results
        let twitterPostId: string | null | undefined = null;
        let facebookPostId: string | null | undefined = null;
        let linkedinPostId: string | null | undefined = null;
        let hasError = false;
        let errorMessage = '';

        if (results.twitter) {
          if (results.twitter.success && results.twitter.postId) {
            twitterPostId = results.twitter.postId;
          } else {
            hasError = true;
            errorMessage += `Twitter: ${results.twitter.error}. `;
          }
        }

        if (results.facebook) {
          if (results.facebook.success && results.facebook.postId) {
            facebookPostId = results.facebook.postId;
          } else {
            hasError = true;
            errorMessage += `Facebook: ${results.facebook.error}. `;
          }
        }

        if (results.linkedin) {
          if (results.linkedin.success && results.linkedin.postId) {
            linkedinPostId = results.linkedin.postId;
          } else {
            hasError = true;
            errorMessage += `LinkedIn: ${results.linkedin.error}. `;
          }
        }

        await storage.updateSocialMediaPost(post.id, {
          status: hasError ? 'failed' : 'posted',
          twitterPostId,
          facebookPostId,
          linkedinPostId,
          errorMessage: hasError ? errorMessage.trim() : null,
          postedAt: new Date(),
        });

        // Update schedule - calculate next run and increment counter
        const nextRun = this.calculateNextRun(schedule);
        const postsCreated = (schedule.postsCreated || 0) + 1;

        // Check if we should deactivate the schedule
        const shouldDeactivate = 
          (schedule.maxPosts && postsCreated >= schedule.maxPosts) ||
          (schedule.endDate && nextRun > schedule.endDate);

        await storage.updateSocialMediaSchedule(schedule.id, {
          lastRun: new Date(),
          nextRun: shouldDeactivate ? null : nextRun,
          isActive: !shouldDeactivate,
        } as any);
        
        // Update posts created separately (not in InsertSchema)
        await storage.updateSocialMediaSchedule(schedule.id, { postsCreated } as any);

        console.log(`Schedule ${schedule.id} processed. Next run: ${nextRun}`);
      }
    } catch (error) {
      console.error('Error processing recurring schedules:', error);
    }
  }

  private calculateNextRun(schedule: SocialMediaSchedule): Date {
    const now = new Date();
    const [hours, minutes] = schedule.timeOfDay.split(':').map(Number);
    const next = new Date(now);
    next.setHours(hours, minutes, 0, 0);

    switch (schedule.frequency) {
      case 'daily':
        // If time has already passed today, schedule for tomorrow
        if (next <= now) {
          next.setDate(next.getDate() + 1);
        }
        break;

      case 'weekly':
        // Schedule for the specified day of week
        const targetDay = schedule.dayOfWeek || 0;
        const currentDay = next.getDay();
        let daysUntilNext = targetDay - currentDay;
        
        if (daysUntilNext <= 0 || (daysUntilNext === 0 && next <= now)) {
          daysUntilNext += 7;
        }
        
        next.setDate(next.getDate() + daysUntilNext);
        break;

      case 'monthly':
        // Schedule for the specified day of month
        const targetDate = schedule.dayOfMonth || 1;
        next.setDate(targetDate);
        
        // If the date has already passed this month, schedule for next month
        if (next <= now) {
          next.setMonth(next.getMonth() + 1);
          next.setDate(targetDate);
        }
        break;

      case 'once':
      default:
        // For one-time posts, don't schedule a next run
        return now;
    }

    return next;
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      checkInterval: '60 seconds',
    };
  }
}

export const schedulerService = new SchedulerService();

// Start the scheduler when the module is loaded
schedulerService.start();
