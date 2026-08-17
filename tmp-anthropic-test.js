const dotenv = require('dotenv');
dotenv.config();
const Anthropic = require('@anthropic-ai/sdk');
const key = process.env.ANTHROPIC_API_KEY;
if (!key) {
  console.error('NO_KEY');
  process.exit(1);
}
const client = new Anthropic({ apiKey: key, timeout: 60000, maxRetries: 1 });
(async () => {
  const models = ['claude-sonnet-4-6', 'claude-sonnet-4-20250514', 'claude-3-7-sonnet-latest', 'claude-3-5-sonnet-latest'];
  for (const model of models) {
    try {
      const resp = await client.messages.create({ model, max_tokens: 16, messages: [{ role: 'user', content: 'Hi' }] });
      console.log(model + ' OK ' + resp.id);
    } catch (err) {
      console.log(model + ' ERR ' + (err && err.status) + ' ' + ((err && err.message) || err));
    }
  }
})();
