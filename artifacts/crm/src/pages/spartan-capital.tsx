import { FileText, Rocket, Trophy } from 'lucide-react';
import { Link } from 'wouter';
import { PlatformEnquiries } from '@/components/platform-enquiries';
import { ShareActivity } from '@/components/share-activity';
import { SlideEngagement } from '@/components/slide-engagement';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSlideAggregateBreakdown, useVtnamSlideAggregateBreakdown } from '@/lib/admin-api';

const VTNAM_SLIDE_NAMES = ['Title', 'Opportunity', 'Market', 'Business Model', 'POC Site', 'Financials', 'Rollout', 'Investment Terms', 'Team', 'Call to Action'];
const ETHEREAL_SLIDE_NAMES = ['Cover', 'The Problem', 'The Solution', 'Product: The Megacluster', 'Market Opportunity', 'Business Model', 'Traction & Validation', 'Competitive Advantage', 'Go-to-Market', 'Growth Trajectory', 'The Team', 'The Investment Opportunity', 'Use of Funds', 'Vision & Milestones', 'Closing'];

export default function SpartanCapitalPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Spartan Capital</h1>
        <p className="text-sm text-muted-foreground mt-1">
          General enquiries and access management from the Spartan Capital investor platform.
        </p>
      </div>

      <Tabs defaultValue="enquiries" className="w-full">
        <TabsList>
          <TabsTrigger value="enquiries">Enquiries</TabsTrigger>
          <TabsTrigger value="pitch-deck">Pitch Deck Access</TabsTrigger>
          <TabsTrigger value="engagement">Slide Engagement</TabsTrigger>
          <TabsTrigger value="shares">Share Activity</TabsTrigger>
          <TabsTrigger value="legacy">Legacy / Unclassified</TabsTrigger>
        </TabsList>
        <TabsContent value="enquiries" className="mt-6">
          <PlatformEnquiries product="spartan" emptyMessage="No general Spartan Capital enquiries yet." />
        </TabsContent>
        <TabsContent value="pitch-deck" className="mt-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Link
              href="/vtnam-sports"
              className="group border border-border bg-card p-6 transition-colors hover:border-primary/60 hover:bg-primary/5"
            >
              <Trophy className="mb-4 h-6 w-6 text-primary" />
              <h2 className="font-bold">VTNAM Sports</h2>
              <p className="mt-2 text-sm text-muted-foreground">Review VTNAM pitch-deck requests, approvals and access status.</p>
              <span className="mt-5 inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
                Open access queue <FileText className="h-3.5 w-3.5" />
              </span>
            </Link>
            <Link
              href="/ethereal-ai"
              className="group border border-border bg-card p-6 transition-colors hover:border-primary/60 hover:bg-primary/5"
            >
              <Rocket className="mb-4 h-6 w-6 text-primary" />
              <h2 className="font-bold">Ethereal.AI</h2>
              <p className="mt-2 text-sm text-muted-foreground">Review Ethereal pitch-deck requests, approvals and engagement.</p>
              <span className="mt-5 inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
                Open access queue <FileText className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </TabsContent>
        <TabsContent value="engagement" className="mt-6">
          <SpartanSlideEngagementOverview />
        </TabsContent>
        <TabsContent value="shares" className="mt-6">
          <ShareActivity product="spartan" emptyMessage="No Spartan Capital share activity yet." />
        </TabsContent>
        <TabsContent value="legacy" className="mt-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Historical enquiries without a reliable product source are kept here so they remain visible without being assigned to the wrong platform.
          </p>
          <PlatformEnquiries product="legacy" emptyMessage="No legacy or unclassified enquiries." />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SpartanSlideEngagementOverview() {
  const vtnam = useVtnamSlideAggregateBreakdown();
  const ethereal = useSlideAggregateBreakdown();

  return (
    <div className="space-y-12">
      <section>
        <h2 className="mb-5 text-lg font-bold">VTNAM Sports</h2>
        <SlideEngagement breakdown={vtnam.data} isLoading={vtnam.isLoading} slideNames={VTNAM_SLIDE_NAMES} title="VTNAM slide engagement heatmap" />
      </section>
      <section>
        <h2 className="mb-5 text-lg font-bold">Ethereal.AI</h2>
        <SlideEngagement breakdown={ethereal.data} isLoading={ethereal.isLoading} slideNames={ETHEREAL_SLIDE_NAMES} title="Ethereal.AI slide engagement heatmap" />
      </section>
    </div>
  );
}