import { useRoute } from "wouter";
import { useGetCrmContact, getGetCrmContactQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail, ExternalLink, MapPin, Building2, Phone, Briefcase } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

export default function ContactDetailPage() {
  const [match, params] = useRoute("/contacts/:id");
  const id = params?.id;

  const { data: contact, isLoading, isError } = useGetCrmContact(id || "", {
    query: { enabled: !!id, queryKey: getGetCrmContactQueryKey(id || "") }
  });

  if (isLoading) return <div className="p-8 font-mono text-muted-foreground">LOADING RECORD...</div>;
  if (isError || !contact) return <div className="p-8 font-mono text-destructive">ERROR: RECORD NOT FOUND.</div>;

  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/contacts" className="inline-flex items-center text-sm font-mono text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" />
        BACK TO CONTACTS
      </Link>

      <div className="flex flex-col md:flex-row gap-6 items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            {contact.firstName || contact.lastName ? `${contact.firstName || ''} ${contact.lastName || ''}` : contact.email}
          </h1>
          <div className="flex items-center gap-3 text-muted-foreground">
            <span className="flex items-center gap-1 font-mono text-sm"><Mail className="w-4 h-4" /> {contact.email}</span>
            {contact.company && <span className="flex items-center gap-1 font-mono text-sm"><Building2 className="w-4 h-4" /> {contact.company}</span>}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {contact.deals?.map(d => (
            <Badge key={d.dealSlug} className="bg-primary text-primary-foreground border-primary px-3 py-1 font-mono uppercase rounded-none">
              {d.dealSlug}
            </Badge>
          ))}
          {(contact as any).source && (
            <Badge variant="outline" className="font-mono uppercase px-3 py-1 rounded-none border-border">
              SRC: {(contact as any).source}
            </Badge>
          )}
          <Badge variant="outline" className={`font-mono uppercase px-3 py-1 rounded-none ${contact.surfeEnrichmentStatus ? 'border-[#E5FF00] text-[#E5FF00]' : 'border-muted text-muted-foreground'}`}>
            {contact.surfeEnrichmentStatus ? `SURFE: ${contact.surfeEnrichmentStatus}` : 'UNENRICHED'}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="rounded-none border-border">
          <CardHeader className="border-b border-border bg-secondary/20 pb-4">
            <CardTitle className="text-sm font-mono tracking-widest text-muted-foreground">ATTRIBUTES</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <dl className="divide-y divide-border font-mono text-sm">
              <div className="grid grid-cols-3 p-4">
                <dt className="text-muted-foreground">JOB TITLE</dt>
                <dd className="col-span-2">{contact.jobTitle || '--'}</dd>
              </div>
              <div className="grid grid-cols-3 p-4">
                <dt className="text-muted-foreground">PHONE</dt>
                <dd className="col-span-2">{contact.phone || '--'}</dd>
              </div>
              <div className="grid grid-cols-3 p-4">
                <dt className="text-muted-foreground">LOCATION</dt>
                <dd className="col-span-2">
                  {[(contact as any).city, contact.country].filter(Boolean).join(', ') || '--'}
                </dd>
              </div>
              <div className="grid grid-cols-3 p-4">
                <dt className="text-muted-foreground">LINKEDIN</dt>
                <dd className="col-span-2">
                  {contact.linkedInUrl ? (
                    <a href={contact.linkedInUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center">
                      VIEW PROFILE <ExternalLink className="w-3 h-3 ml-1" />
                    </a>
                  ) : '--'}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="rounded-none border-border">
          <CardHeader className="border-b border-border bg-secondary/20 pb-4">
            <CardTitle className="text-sm font-mono tracking-widest text-muted-foreground">SYSTEM METADATA</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <dl className="divide-y divide-border font-mono text-sm">
              <div className="grid grid-cols-3 p-4">
                <dt className="text-muted-foreground">ID</dt>
                <dd className="col-span-2 text-xs truncate" title={contact.id}>{contact.id}</dd>
              </div>
              <div className="grid grid-cols-3 p-4">
                <dt className="text-muted-foreground">CREATED</dt>
                <dd className="col-span-2">{format(new Date(contact.createdAt), 'yyyy-MM-dd HH:mm:ss')}</dd>
              </div>
              {(contact as any).updatedAt && (
                <div className="grid grid-cols-3 p-4">
                  <dt className="text-muted-foreground">UPDATED</dt>
                  <dd className="col-span-2">{format(new Date((contact as any).updatedAt), 'yyyy-MM-dd HH:mm:ss')}</dd>
                </div>
              )}
              <div className="grid grid-cols-3 p-4">
                <dt className="text-muted-foreground">SURFE STATUS</dt>
                <dd className="col-span-2 text-xs">{contact.surfeEnrichmentStatus || '--'}</dd>
              </div>
              {contact.hubspotContactId && (
                <div className="grid grid-cols-3 p-4">
                  <dt className="text-muted-foreground">HUBSPOT ID</dt>
                  <dd className="col-span-2 text-xs">{contact.hubspotContactId}</dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-none border-border">
        <CardHeader className="border-b border-border bg-secondary/20 pb-4">
          <CardTitle className="text-sm font-mono tracking-widest text-muted-foreground">COMMUNICATION TIMELINE</CardTitle>
        </CardHeader>
        <CardContent className="p-8 text-center text-muted-foreground font-mono text-sm border-dashed border border-border m-4">
          EMAIL HISTORY SYNC IS CURRENTLY UNAVAILABLE. PLANNED FOR V2.
        </CardContent>
      </Card>
    </div>
  );
}
