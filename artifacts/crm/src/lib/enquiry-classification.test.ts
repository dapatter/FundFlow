import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyEnquirySource } from './enquiry-classification';

test('classifies Spartan investor platform and chat enquiries', () => {
  assert.equal(classifyEnquirySource('spartan-capital-landing'), 'spartan');
  assert.equal(classifyEnquirySource('ai-deal-assistant:investors'), 'spartan');
});

test('classifies VTNAM investor platform and chat enquiries', () => {
  assert.equal(classifyEnquirySource('spartan-capital-landing:vtnam-sports'), 'vtnam');
  assert.equal(classifyEnquirySource('ai-deal-assistant:vtnam'), 'vtnam');
  assert.equal(classifyEnquirySource('Direct'), 'vtnam');
  assert.equal(classifyEnquirySource('mail.google.com'), 'vtnam');
  assert.equal(classifyEnquirySource('www.linkedin.com'), 'vtnam');
});

test('classifies Ethereal investor platform and chat enquiries', () => {
  assert.equal(classifyEnquirySource('spartan-capital-landing:ethereal-ai'), 'ethereal');
  assert.equal(classifyEnquirySource('ai-deal-assistant:ethereal'), 'ethereal');
});

test('keeps unknown sources visible as legacy', () => {
  assert.equal(classifyEnquirySource('unknown-referrer.example'), 'legacy');
  assert.equal(classifyEnquirySource(null), 'legacy');
});