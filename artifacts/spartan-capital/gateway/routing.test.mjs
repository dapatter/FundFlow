import assert from 'node:assert/strict';
import test from 'node:test';

import { isBlockedHost, siteForHost } from './routing.mjs';

test('blocks the retired Ethereal hostname without blocking shared services', () => {
  for (const host of ['etherealai.spartancapital.com.au', 'ETHEREALAI.SPARTANCAPITAL.COM.AU:443', 'etherealai.spartancapital.com.au.']) {
    assert.equal(isBlockedHost(host), true);
  }
  for (const host of ['spartancapital.com.au', 'www.spartancapital.com.au', 'investments.spartancapital.com.au', 'vtnamsports.spartancapital.com.au', 'localhost', '']) {
    assert.equal(isBlockedHost(host), false);
  }
});

test('routes every published hostname to its intended site', () => {
  assert.equal(siteForHost('etherealai.spartancapital.com.au'), 'ethereal');
  assert.equal(siteForHost('etherealai.com.au'), 'ethereal');
  assert.equal(siteForHost('investments.spartancapital.com.au'), 'investors');
  assert.equal(siteForHost('spartancapital.com.au'), 'investors');
  assert.equal(siteForHost('www.spartancapital.com.au'), 'investors');
  assert.equal(siteForHost('vtnamsports.spartancapital.com.au'), 'spartan');
});

test('normalizes hostname case and port', () => {
  assert.equal(
    siteForHost('EtherealAI.SpartanCapital.com.au:443'),
    'ethereal',
  );
});

test('does not route unknown or lookalike hostnames to another site', () => {
  assert.equal(siteForHost('investments.attacker.example'), 'spartan');
  assert.equal(
    siteForHost('fake.etherealai.spartancapital.com.au'),
    'spartan',
  );
  assert.equal(siteForHost(''), 'spartan');
});

test('supports exact environment overrides without label fallbacks', () => {
  const env = {
    ETHEREAL_DOMAINS: 'preview.ethereal.example',
    INVESTORS_DOMAINS: 'preview.investors.example',
    INVESTORS_APEX_DOMAINS: 'investors.example',
  };

  assert.equal(siteForHost('preview.ethereal.example', env), 'ethereal');
  assert.equal(siteForHost('preview.investors.example', env), 'investors');
  assert.equal(siteForHost('investors.example', env), 'investors');
  assert.equal(siteForHost('etherealai.spartancapital.com.au', env), 'spartan');
  assert.equal(siteForHost('investments.attacker.example', env), 'spartan');
});