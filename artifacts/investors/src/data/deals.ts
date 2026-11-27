export type TransactionStatus = 'OPEN' | 'COMPLETED';

export interface Transaction {
  id: string;
  promoterText: string; // role line rendered on the tombstone
  companyName: string;
  description: string;
  amount: string;
  returns?: string; // headline return metrics rendered on the tombstone
  status: TransactionStatus;
  date: string;
  href?: string;
}

export const transactions: Transaction[] = [
  {
    id: 'vtnam',
    promoterText: 'has been retained as exclusive corporate advisor for',
    companyName: 'VTNAM Sports Management',
    description: 'Padel Tennis Expansion, Vietnam',
    amount: 'A$2,500,000 Target Raise: Min. Investment A$50,000',
    returns: '20.41% target IRR · 26% market CAGR',
    status: 'OPEN',
    date: '2026',
    href: 'https://vtnamsports.spartancapital.com.au'
  },
  {
    id: 'completed-1',
    promoterText: 'acted as exclusive financial advisor to',
    companyName: 'Details available upon request',
    description: 'Strategic Acquisition in Real Assets',
    amount: 'Undisclosed',
    status: 'COMPLETED',
    date: '2025',
  }
];
