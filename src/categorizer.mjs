/**
 * 2026 IRS Schedule C Categories & Line Mappings
 * Form 1040 Schedule C (Profit or Loss From Business)
 */

export const SCHEDULE_C_LINES = [
  { line: 'Line 8', name: 'Advertising', keywords: ['google ads', 'meta ads', 'facebook ads', 'twitter ads', 'linkedin ads', 'billboard', 'flyer', 'adroll', 'promoted', 'sponsor'] },
  { line: 'Line 9', name: 'Car and truck expenses', keywords: ['gas', 'fuel', 'chevron', 'shell', 'exxon', 'oil change', 'parking', 'toll', 'auto repair', 'car wash', 'uber', 'lyft'] },
  { line: 'Line 10', name: 'Commissions and fees', keywords: ['commission', 'paypal fee', 'stripe fee', 'square fee', 'processing fee', 'merchant fee', 'brokerage fee', 'wire fee'] },
  { line: 'Line 11', name: 'Contract labor', keywords: ['upwork', 'fiverr', 'contractor', 'freelance', 'subcontractor', 'toptal', '1099'] },
  { line: 'Line 13', name: 'Depreciation and section 179 expense', keywords: ['depreciation', 'section 179', 'asset purchase'] },
  { line: 'Line 16b', name: 'Other interest', keywords: ['business loan interest', 'credit card interest', 'finance charge', 'loan interest'] },
  { line: 'Line 17', name: 'Legal and professional services', keywords: ['legal', 'attorney', 'lawyer', 'cpa', 'accounting', 'tax prep', 'bookkeeping', 'notary', 'consulting'] },
  { line: 'Line 18', name: 'Office expense', keywords: ['office depot', 'staples', 'paper', 'printer', 'ink', 'stationery', 'postage', 'usps', 'ups', 'fedex', 'notion', 'slack', 'zoom', 'software', 'gsuite', 'google workspace', 'microsoft 365', 'github', 'aws', 'cloud', 'digitalocean', 'vercel', 'cloudflare', 'domain', 'godaddy', 'namecheap'] },
  { line: 'Line 20a', name: 'Rent or lease - Vehicles/machinery/equipment', keywords: ['equipment rental', 'machinery lease', 'vehicle lease', 'hertz rental'] },
  { line: 'Line 20b', name: 'Rent or lease - Other business property', keywords: ['office rent', 'wework', 'coworking', 'regus', 'storage unit', 'warehouse rent'] },
  { line: 'Line 21', name: 'Repairs and maintenance', keywords: ['repair', 'maintenance', 'plumbing', 'hvac', 'electrician', 'hardware repair'] },
  { line: 'Line 22', name: 'Supplies', keywords: ['supplies', 'materials', 'cleaning supplies', 'packaging supplies', 'boxes', 'bubble wrap'] },
  { line: 'Line 23', name: 'Taxes and licenses', keywords: ['business license', 'state filing fee', 'franchise tax', 'llc fee', 'permit', 'property tax', 'sales tax paid'] },
  { line: 'Line 24a', name: 'Travel', keywords: ['hotel', 'airbnb', 'flight', 'airline', 'delta', 'united', 'american airlines', 'southwest', 'train', 'amtrak', 'car rental'] },
  { line: 'Line 24b', name: 'Deductible meals (50%)', keywords: ['restaurant', 'cafe', 'coffee', 'starbucks', 'diner', 'lunch', 'dinner', 'client dinner', 'catering', 'doordash', 'ubereats'] },
  { line: 'Line 25', name: 'Utilities', keywords: ['electric', 'electricity', 'water', 'internet', 'comcast', 'verizon', 'att', 'at&t', 'spectrum', 'phone bill'] },
  { line: 'Line 27a', name: 'Other expenses', keywords: ['education', 'course', 'training', 'books', 'subscription', 'membership', 'conference ticket', 'dues'] },
  { line: 'Income', name: 'Gross Receipts / Sales', keywords: ['deposit', 'client payment', 'stripe payout', 'invoice payment', 'revenue', 'wire in', 'ach credit', 'sales'] },
];

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const INCOME_LINE = SCHEDULE_C_LINES.find(l => l.line === 'Income');
const INCOME_RE = new RegExp(INCOME_LINE.keywords.map(escapeRegExp).join('|'));

const EXPENSE_KEYWORD_MAP = new Map();
const EXPENSE_KEYWORDS = [];
for (const cat of SCHEDULE_C_LINES) {
  if (cat.line === 'Income') continue;
  for (const kw of cat.keywords) {
    if (!EXPENSE_KEYWORD_MAP.has(kw)) {
      EXPENSE_KEYWORD_MAP.set(kw, { line: cat.line, category: cat.name, confidence: 0.85 });
      EXPENSE_KEYWORDS.push(kw);
    }
  }
}
const EXPENSE_RE = new RegExp(EXPENSE_KEYWORDS.map(escapeRegExp).join('|'));

const INCOME_RESULT = Object.freeze({ line: 'Income', category: 'Gross Receipts / Sales', confidence: 0.9 });
const UNCATEGORIZED_RESULT = Object.freeze({ line: 'Line 27a', category: 'Other expenses (Uncategorized)', confidence: 0.3 });
const AMOUNT_STRIP_RE = /[^0-9.-]/g;

export function categorizeTransaction(description, amount = 0) {
  const desc = String(description).toLowerCase();

  // If positive credit and sounds like revenue
  if (amount > 0 && INCOME_RE.test(desc)) {
    return { ...INCOME_RESULT };
  }

  const m = EXPENSE_RE.exec(desc);
  if (m) {
    return { ...EXPENSE_KEYWORD_MAP.get(m[0]) };
  }

  return { ...UNCATEGORIZED_RESULT };
}

export function parseCSV(csvText) {
  const lines = csvText.trim().split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length === 0) return [];

  // Simple RFC4180-aware CSV parser with unquoted fast path
  function parseRow(rowStr) {
    if (!rowStr.includes('"')) {
      const parts = rowStr.split(',');
      for (let i = 0; i < parts.length; i++) parts[i] = parts[i].trim();
      return parts;
    }
    const cells = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < rowStr.length; i++) {
      const char = rowStr[i];
      if (char === '"' && (i === 0 || rowStr[i - 1] !== '\\')) {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        cells.push(cur.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
        cur = '';
      } else {
        cur += char;
      }
    }
    cells.push(cur.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
    return cells;
  }

  const header = parseRow(lines[0]).map(h => h.toLowerCase());

  // Detect date, description, and amount columns
  let dateIdx = header.findIndex(h => h.includes('date') || h.includes('time'));
  let descIdx = header.findIndex(h => h.includes('desc') || h.includes('payee') || h.includes('memo') || h.includes('name'));
  let amountIdx = header.findIndex(h => h.includes('amount') || h.includes('total') || h.includes('debit') || h.includes('net'));

  if (dateIdx === -1) dateIdx = 0;
  if (descIdx === -1) descIdx = 1;
  if (amountIdx === -1) amountIdx = 2;

  const minCols = Math.max(dateIdx, descIdx, amountIdx);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseRow(lines[i]);
    if (cols.length <= minCols) continue;

    const rawDate = cols[dateIdx] || '';
    const rawDesc = cols[descIdx] || '';
    const rawAmt = parseFloat((cols[amountIdx] || '0').replace(AMOUNT_STRIP_RE, '')) || 0;

    const cat = categorizeTransaction(rawDesc, rawAmt);

    rows.push({
      date: rawDate,
      description: rawDesc,
      amount: rawAmt,
      line: cat.line,
      category: cat.category,
      confidence: cat.confidence
    });
  }

  return rows;
}

export function generateScheduleCSummary(transactions) {
  const summary = {};
  for (const item of SCHEDULE_C_LINES) {
    summary[item.line] = {
      line: item.line,
      name: item.name,
      totalAmount: 0,
      count: 0
    };
  }

  summary['Line 27a (Uncategorized)'] = {
    line: 'Line 27a',
    name: 'Other expenses (Uncategorized)',
    totalAmount: 0,
    count: 0
  };

  let totalExpenses = 0;
  let grossIncome = 0;

  for (const t of transactions) {
    const key = t.line === 'Income' ? 'Income' : (summary[t.line] ? t.line : 'Line 27a (Uncategorized)');
    const target = summary[key] || summary['Line 27a (Uncategorized)'];
    
    const absAmt = Math.abs(t.amount);
    target.totalAmount += absAmt;
    target.count += 1;

    if (t.line === 'Income') {
      grossIncome += absAmt;
    } else {
      totalExpenses += absAmt;
    }
  }

  return {
    breakdown: Object.values(summary).filter(s => s.count > 0),
    grossIncome: Math.round(grossIncome * 100) / 100,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
    netProfit: Math.round((grossIncome - totalExpenses) * 100) / 100,
    transactionCount: transactions.length
  };
}
