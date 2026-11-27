import { format } from 'date-fns';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  type InvestorEnquiry,
  useDeleteInvestorEnquiry,
  useInvestorEnquiries,
} from '@/lib/admin-api';
import { classifyEnquirySource, type EnquiryProduct } from '@/lib/enquiry-classification';

export function PlatformEnquiries({
  product,
  emptyMessage,
}: {
  product: EnquiryProduct;
  emptyMessage: string;
}) {
  const { data: enquiries, isLoading } = useInvestorEnquiries();
  const del = useDeleteInvestorEnquiry();

  if (isLoading) {
    return <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }

  const filtered = enquiries?.filter((enquiry: InvestorEnquiry) => classifyEnquirySource(enquiry.referralSource) === product) || [];

  return (
    <div className="space-y-4">
      {filtered.map((enquiry) => (
        <div
          key={enquiry.id}
          className="border border-border bg-card p-6 flex flex-col md:flex-row justify-between items-start gap-6"
          data-testid={`row-${product}-enquiry-${enquiry.id}`}
        >
          <div className="flex-1 w-full">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="font-bold text-lg">{enquiry.name}</div>
              {enquiry.investmentAmount && (
                <div className="font-mono text-primary font-bold bg-primary/10 px-3 py-1 border border-primary/20 text-sm">
                  {enquiry.investmentAmount}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1 text-sm font-mono text-muted-foreground mb-2">
              <span>{enquiry.email}</span>
              {enquiry.phone && <span>{enquiry.phone}</span>}
              {enquiry.referralSource && <span>Source: {enquiry.referralSource}</span>}
            </div>
            {enquiry.message && (
              <div className="bg-secondary/50 border border-border p-4 text-sm italic mt-4">
                {enquiry.message}
              </div>
            )}
            <div className="text-xs text-muted-foreground mt-4 font-mono">
              Submitted: {format(new Date(enquiry.submittedAt), 'MMM d, HH:mm')}
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => del.mutate(enquiry.id)}
            disabled={del.isPending}
            className="text-muted-foreground hover:text-destructive"
            data-testid={`button-delete-${product}-enquiry-${enquiry.id}`}
          >
            <Trash2 className="w-5 h-5" />
          </Button>
        </div>
      ))}
      {filtered.length === 0 && (
        <div className="p-8 border border-border border-dashed text-center text-muted-foreground font-mono text-sm">
          {emptyMessage}
        </div>
      )}
    </div>
  );
}