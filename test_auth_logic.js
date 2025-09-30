// Test if the actual clearing happens
import { addEnvironment } from './dist/config/manager.js';

async function testActualBehavior() {
  console.log('Testing validation...\n');
  
  try {
    const invalidEnv = {
      name: 'test-both-auths',
      anthropicBaseUrl: 'https://api.anthropic.com',
      anthropicApiKey: 'sk-test-123',
      anthropicAuthToken: 'token-test-123'
    };
    
    console.log('Attempting to add environment with BOTH auth methods...');
    await addEnvironment(invalidEnv);
    console.log('FAIL: Added despite having both');
    process.exit(1);
  } catch (error) {
    console.log('PASS: Rejected with both auth methods');
    console.log('Error:', error.message);
  }
  
  console.log('\nValidation works!');
}

testActualBehavior().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
