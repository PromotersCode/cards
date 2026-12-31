const test = require('node:test');
const assert = require('node:assert/strict');
process.env.LOCAL_DB_FILE = 'memory';
process.env.DB = 'local';
const store = require('../lib/store');
const sumit = require('../lib/sumit');
test('SUMIT redirects only Bit requests to UpayBit', async t => {
  t.mock.method(store, 'getSettings', async () => ({companyId:'123',apiKey:'fake',bitEnabled:true,maxPayments:'4'}));
  const sent = [];
  t.mock.method(global, 'fetch', async (url, opts) => {
    sent.push(JSON.parse(opts.body));
    return {json: async () => ({Status:0,Data:{RedirectURL:'https://example.org/pay'}})};
  });
  const baseUrl='https://example.org', order={id:1,total:1250,public_token:'abc',customer_name:'test'};
  for (const method of ['bit','card']) await sumit.createPayment({order,method,baseUrl});
  await sumit.testConnection(baseUrl,'bit');
  await sumit.testConnection(baseUrl);
  for (const i of [0,2]) {
    assert.equal(sent[i].AutomaticallyRedirectToProviderPaymentPage,'UpayBit');
    assert.equal(sent[i].MaximumPayments,1);
    assert.equal(sent[i].Payments_Count,1);
    assert.equal(sent[i+1].AutomaticallyRedirectToProviderPaymentPage,undefined);
  }
  assert.equal(sent[1].MaximumPayments,4);
  assert.equal(sent[0].Items[0].UnitPrice,12.5);
  assert.equal(sent[0].RedirectURL,sent[1].RedirectURL);
  assert.equal(sent[0].ExternalIdentifier,'abc');
});
