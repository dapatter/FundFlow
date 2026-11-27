function domainList(value, fallback) {
  return (value || fallback)
    .split(',')
    .map((domain) => domain.trim().toLowerCase())
    .filter(Boolean);
}

export function isBlockedHost(hostHeader) {
  const hostname = (hostHeader || '').trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  return hostname === 'etherealai.spartancapital.com.au';
}

export function siteForHost(hostHeader, env = process.env) {
  const hostname = (hostHeader || '').trim().toLowerCase().replace(/:\d+$/, '');
  const etherealDomains = domainList(
    env.ETHEREAL_DOMAINS,
    'etherealai.spartancapital.com.au,etherealai.com.au',
  );
  const investorDomains = domainList(
    env.INVESTORS_DOMAINS,
    'investments.spartancapital.com.au',
  );
  const investorApexDomains = domainList(
    env.INVESTORS_APEX_DOMAINS,
    'spartancapital.com.au,www.spartancapital.com.au',
  );

  if (etherealDomains.includes(hostname)) return 'ethereal';
  if (
    investorDomains.includes(hostname) ||
    investorApexDomains.includes(hostname)
  ) {
    return 'investors';
  }
  return 'spartan';
}