import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { categorizeTransaction, parseCSV, generateScheduleCSummary } from '../src/categorizer.mjs';

describe('2026 Schedule C Categorizer & CSV Parser', () => {
  it('correctly maps known merchant descriptions to Schedule C lines', () => {
    assert.equal(categorizeTransaction('Google Ads campaign').line, 'Line 8');
    assert.equal(categorizeTransaction('Shell gas station').line, 'Line 9');
    assert.equal(categorizeTransaction('Stripe fee deduction').line, 'Line 10');
    assert.equal(categorizeTransaction('Upwork contractor invoice').line, 'Line 11');
    assert.equal(categorizeTransaction('CPA tax prep fee').line, 'Line 17');
    assert.equal(categorizeTransaction('Github copilot subscription').line, 'Line 18');
    assert.equal(categorizeTransaction('AWS cloud services').line, 'Line 18');
    assert.equal(categorizeTransaction('WeWork monthly desk').line, 'Line 20b');
    assert.equal(categorizeTransaction('Delta air lines flight').line, 'Line 24a');
    assert.equal(categorizeTransaction('Starbucks client coffee').line, 'Line 24b');
    assert.equal(categorizeTransaction('Comcast internet business').line, 'Line 25');
  });

  it('correctly identifies gross income deposits', () => {
    const res = categorizeTransaction('Stripe payout client revenue', 1500.0);
    assert.equal(res.line, 'Income');
    assert.equal(res.category, 'Gross Receipts / Sales');
  });

  it('parses CSV input and calculates Schedule C summary', () => {
    const csv = `Date,Description,Amount
2026-01-10,Stripe payout client sales,3500.00
2026-01-12,AWS Cloud Hosting,-120.50
2026-01-15,Starbucks client meeting,-18.25
2026-01-20,Google Ads PPC,-250.00
2026-01-22,Shell Fuel station,-45.00
`;
    const rows = parseCSV(csv);
    assert.equal(rows.length, 5);
    assert.equal(rows[0].line, 'Income');
    assert.equal(rows[1].line, 'Line 18');
    assert.equal(rows[2].line, 'Line 24b');
    assert.equal(rows[3].line, 'Line 8');
    assert.equal(rows[4].line, 'Line 9');

    const summary = generateScheduleCSummary(rows);
    assert.equal(summary.grossIncome, 3500.0);
    assert.equal(summary.totalExpenses, 433.75);
    assert.equal(summary.netProfit, 3066.25);
    assert.equal(summary.transactionCount, 5);
  });

  it('handles quotes and edge cases in CSV formatting', () => {
    const csv = `Date,Description,Amount
"2026-02-01","Stripe, Inc. monthly processing fee",-15.50
"2026-02-02","Payment from Acme, LLC: Deposit",1200.00
`;
    const rows = parseCSV(csv);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].description, 'Stripe, Inc. monthly processing fee');
    assert.equal(rows[0].line, 'Line 10');
    assert.equal(rows[1].description, 'Payment from Acme, LLC: Deposit');
    assert.equal(rows[1].line, 'Income');
  });
});
