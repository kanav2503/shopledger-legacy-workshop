'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');
const reports = require('../lib/reports');

const items = [
  { id: 1, sku: 'GRN-001', name: 'Rice', hsn: '1006', price: 640, qty: 1 },
  { id: 8, sku: 'BEV-001', name: 'Tea', hsn: '0902', price: 140, qty: 1 }
];

function invoiceAmounts(figures) {
  return {
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    lineGstPercent: figures.rows.map(function (row) { return row.gstPercent; }),
    lineGstAmounts: figures.rows.map(function (row) { return row.lineTax; })
  };
}

function checkoutAmounts(totals) {
  return {
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    cgst: totals.cgst,
    sgst: totals.sgst,
    total: totals.total,
    lineGstPercent: totals.lines.map(function (line) { return line.gstPercent; }),
    lineGstAmounts: totals.lines.map(function (line) { return line.tax; })
  };
}

test('CURRENT BEHAVIOUR: checkout applies HSN rates after proportional coupon discount', function () {
  const totals = pricing.computeTotals(items, 'SAVE10');

  assert.deepEqual(totals, {
    subtotal: 780,
    discount: 78,
    taxable: 702,
    tax: 51.48,
    cgst: 25.74,
    sgst: 25.74,
    total: 753.48,
    lines: [
      { id: 1, name: 'Rice', hsn: '1006', gstPercent: 5, gross: 640, discount: 64, taxable: 576, tax: 28.8, net: 604.8 },
      { id: 8, name: 'Tea', hsn: '0902', gstPercent: 18, gross: 140, discount: 14, taxable: 126, tax: 22.68, net: 148.68 }
    ]
  });
});

test('CURRENT BEHAVIOUR: invoice figures match checkout for mixed-HSN SAVE10 order', function () {
  const checkout = pricing.computeTotals(items, 'SAVE10');
  const figures = invoice.computeInvoiceFigures({ items, coupon: 'SAVE10' });

  assert.deepEqual(invoiceAmounts(figures), checkoutAmounts(checkout));
  assert.deepEqual(figures.rows.map(function (row) { return row.line; }), [640, 140]);
});

test('CURRENT BEHAVIOUR: GST reconciliation reports matching invoice and order-ledger totals', function () {
  const ledgerTotals = pricing.computeTotals(items, 'SAVE10');
  const result = reports.getGstReconciliation({
    orders: [{
      id: 1001,
      date: '28/11/2026',
      customer: 'In-memory customer',
      coupon: 'SAVE10',
      status: 'completed',
      items,
      subtotal: ledgerTotals.subtotal,
      discount: ledgerTotals.discount,
      tax: ledgerTotals.tax,
      total: ledgerTotals.total
    }]
  });

  assert.equal(result.totalChecked, 1);
  assert.equal(result.mismatchCount, 0);
  assert.equal(result.totalDelta, 0);
  assert.equal(result.rows[0].ledgerTax, 51.48);
  assert.equal(result.rows[0].invoiceTax, 51.48);
  assert.equal(result.rows[0].ledgerTotal, 753.48);
  assert.equal(result.rows[0].invoiceTotal, 753.48);
  assert.equal(result.rows[0].delta, 0);
  assert.equal(result.rows[0].matched, true);
});

test('CURRENT BEHAVIOUR: invoice applies the SAVE10 discount cap like checkout', function () {
  const capItems = [
    { id: 1, sku: 'GRN-001', name: 'Rice', hsn: '1006', price: 2000, qty: 1 }
  ];
  const checkout = pricing.computeTotals(capItems, 'SAVE10');
  const figures = invoice.computeInvoiceFigures({ items: capItems, coupon: 'SAVE10' });

  assert.deepEqual(invoiceAmounts(figures), checkoutAmounts(checkout));
  assert.equal(figures.discount, 150);
  assert.equal(figures.tax, 92.5);
  assert.equal(figures.total, 1942.5);
});

test('CURRENT BEHAVIOUR: no-coupon invoice uses 5% and 12% HSN rates like checkout', function () {
  const slabItems = [
    { id: 1, sku: 'GRN-001', name: 'Rice', hsn: '1006', price: 100, qty: 1 },
    { id: 6, sku: 'DRY-001', name: 'Ghee', hsn: '0405', price: 100, qty: 1 }
  ];
  const checkout = pricing.computeTotals(slabItems, '');
  const figures = invoice.computeInvoiceFigures({ items: slabItems, coupon: '' });

  assert.deepEqual(invoiceAmounts(figures), checkoutAmounts(checkout));
  assert.equal(figures.tax, 17);
  assert.equal(figures.total, 217);
});

test('CURRENT BEHAVIOUR: rendered invoice shows checkout GST and total without a mismatch notice', function () {
  const totals = pricing.computeTotals(items, 'SAVE10');
  const html = invoice.render({
    id: 1001,
    date: '28/11/2026',
    customer: 'In-memory customer',
    paymentMode: 'cash',
    status: 'completed',
    items,
    coupon: 'SAVE10',
    total: totals.total
  });

  assert.match(html, /<td class="r">5%<\/td>/);
  assert.match(html, /<td class="r">18%<\/td>/);
  assert.match(html, /28\.80/);
  assert.match(html, /22\.68/);
  assert.match(html, /CGST \+ SGST \(Total GST\)<\/td><td class="r">[^0-9]*51\.48/);
  assert.match(html, /Coupon Discount \(SAVE10\)/);
  assert.match(html, /Invoice Total<\/td><td class="r">[^0-9]*753\.48/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
