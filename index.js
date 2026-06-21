require('dotenv').config();
const { PlaidApi, PlaidEnvironments, Configuration } = require('plaid');
const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');

// Set up Plaid
const config = new Configuration({
  basePath: PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(config);

// Set up Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// Set up Anthropic
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

async function categorizeTransaction(name, amount) {
  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 100,
    messages: [
      {
        role: 'user',
        content: `Categorize this transaction into one of these categories: Food & Drink, Shopping, Travel, Entertainment, Healthcare, Utilities, Other.

Transaction: "${name}" for $${amount}

Reply with just the category name, nothing else.`
      }
    ]
  });

  return message.content[0].text.trim();
}

async function generateSpendingSummary(rows) {
  const categoryTotals = rows.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});

  const summaryData = Object.entries(categoryTotals)
    .map(([cat, total]) => `${cat}: $${total.toFixed(2)}`)
    .join('\n');

  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 300,
    messages: [
      {
        role: 'user',
        content: `You are a personal finance assistant. Based on this spending data, write a 3-4 sentence plain-English summary of the user's spending patterns. Be specific about the numbers.

Spending by category:
${summaryData}

Write a helpful, conversational summary.`
      }
    ]
  });

  return message.content[0].text.trim();
}

async function getAndStoreTransactions() {
  // Pull from Plaid
  const response = await plaidClient.transactionsGet({
    access_token: process.env.PLAID_ACCESS_TOKEN,
    start_date: '2026-01-01',
    end_date: '2026-06-20',
  });

  const transactions = response.data.transactions;
  console.log(`Found ${transactions.length} transactions`);

  // Categorize and format each transaction
  const rows = [];
  for (const t of transactions) {
    const category = await categorizeTransaction(t.name, t.amount);
    console.log(`${t.name} → ${category}`);
    rows.push({
      id: t.transaction_id,
      date: t.date,
      name: t.name,
      amount: t.amount,
      category: category,
      account_id: t.account_id,
    });
  }

  // Upsert into Supabase
  const { error } = await supabase
    .from('transactions')
    .upsert(rows);

  if (error) {
    console.error('Error inserting transactions:', error);
  } else {
    console.log(`Successfully stored ${rows.length} transactions with AI categories`);
  }

  console.log('\n--- AI Spending Summary ---');
  const summary = await generateSpendingSummary(rows);
  console.log(summary);

  const { error: summaryError } = await supabase
    .from('summaries')
    .insert({ summary: summary });

  if (summaryError) {
    console.error('Error saving summary:', summaryError);
  } else {
    console.log('Summary saved to Supabase.');
  }
}

getAndStoreTransactions();