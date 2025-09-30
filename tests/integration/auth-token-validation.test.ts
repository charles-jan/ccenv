import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import {
  validateEnvironment,
  addEnvironment,
  getEnvironment,
  loadConfig,
} from '../../src/config/manager.js';

describe('Auth Token Validation Tests', () => {
  let testConfigDir: string;
  let originalHome: string;

  beforeEach(async () => {
    // Create temporary directory for test config
    testConfigDir = await fs.mkdtemp(join(tmpdir(), 'ccenv-auth-test-'));
    originalHome = process.env.HOME || '';

    // Mock home directory to point to our test directory
    process.env.HOME = testConfigDir;
  });

  afterEach(async () => {
    // Restore original home
    process.env.HOME = originalHome;

    // Clean up test directory
    try {
      await fs.rm(testConfigDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('Environment validation with auth tokens', () => {
    test('should accept environment with only API key', async () => {
      const env = {
        name: 'api-only',
        anthropicBaseUrl: 'https://api.anthropic.com',
        anthropicApiKey: 'sk-ant-api03-test123456789',
      };

      await expect(validateEnvironment(env)).resolves.toBeUndefined();
    });

    test('should accept environment with only auth token', async () => {
      const env = {
        name: 'token-only',
        anthropicBaseUrl: 'https://api.anthropic.com',
        anthropicAuthToken: 'test-auth-token-123456789',
      };

      await expect(validateEnvironment(env)).resolves.toBeUndefined();
    });

    test('should reject environment with both API key and auth token', async () => {
      const env = {
        name: 'both-invalid',
        anthropicBaseUrl: 'https://api.anthropic.com',
        anthropicApiKey: 'sk-ant-api03-test123456789',
        anthropicAuthToken: 'test-auth-token-123456789',
      };

      await expect(validateEnvironment(env)).rejects.toThrow(
        'Environment cannot have both ANTHROPIC_API_KEY and ANTHROPIC_AUTH_TOKEN'
      );
    });

    test('should reject environment with neither API key nor auth token', async () => {
      const env = {
        name: 'neither-invalid',
        anthropicBaseUrl: 'https://api.anthropic.com',
      };

      await expect(validateEnvironment(env)).rejects.toThrow(
        'Environment must have either ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN'
      );
    });
  });

  describe('Environment storage and retrieval', () => {
    test('should store and retrieve API key environment', async () => {
      const env = {
        name: 'api-env',
        anthropicBaseUrl: 'https://api.anthropic.com',
        anthropicApiKey: 'sk-ant-api03-test123456789',
      };

      await addEnvironment(env);
      const retrieved = await getEnvironment('api-env');

      expect(retrieved).toEqual(env);
      expect(retrieved?.anthropicApiKey).toBe('sk-ant-api03-test123456789');
      expect(retrieved?.anthropicAuthToken).toBeUndefined();
    });

    test('should store and retrieve auth token environment', async () => {
      const env = {
        name: 'token-env',
        anthropicBaseUrl: 'https://api.anthropic.com',
        anthropicAuthToken: 'test-auth-token-123456789',
      };

      await addEnvironment(env);
      const retrieved = await getEnvironment('token-env');

      expect(retrieved).toEqual(env);
      expect(retrieved?.anthropicAuthToken).toBe('test-auth-token-123456789');
      expect(retrieved?.anthropicApiKey).toBeUndefined();
    });

    test('should prevent adding invalid environments', async () => {
      const invalidEnv = {
        name: 'invalid',
        anthropicBaseUrl: 'https://api.anthropic.com',
        anthropicApiKey: 'sk-ant-api03-test123456789',
        anthropicAuthToken: 'test-auth-token-123456789',
      };

      await expect(addEnvironment(invalidEnv)).rejects.toThrow(
        'Environment cannot have both ANTHROPIC_API_KEY and ANTHROPIC_AUTH_TOKEN'
      );

      // Verify the invalid environment wasn't added to the existing environments
      const invalidEnvExists = await getEnvironment('invalid');
      expect(invalidEnvExists).toBeUndefined();
    });

    test('should overwrite existing environment with different auth method', async () => {
      // Start with API key environment
      const apiEnv = {
        name: 'test-env',
        anthropicBaseUrl: 'https://api.anthropic.com',
        anthropicApiKey: 'sk-ant-api03-test123456789',
      };

      await addEnvironment(apiEnv);

      // Update to auth token environment
      const tokenEnv = {
        name: 'test-env',
        anthropicBaseUrl: 'https://api.anthropic.com',
        anthropicAuthToken: 'test-auth-token-123456789',
      };

      await addEnvironment(tokenEnv);

      // Verify the update
      const retrieved = await getEnvironment('test-env');
      expect(retrieved?.anthropicAuthToken).toBe('test-auth-token-123456789');
      expect(retrieved?.anthropicApiKey).toBeUndefined();

      // Verify the environment was updated correctly (don't check total count due to shared state)
      const config = await loadConfig();
      const testEnv = config.environments.find(env => env.name === 'test-env');
      expect(testEnv?.anthropicAuthToken).toBe('test-auth-token-123456789');
      expect(testEnv?.anthropicApiKey).toBeUndefined();
    });
  });

  describe('Mixed environment configurations', () => {
    test('should handle multiple environments with different auth methods', async () => {
      const apiEnv = {
        name: 'api-env',
        anthropicBaseUrl: 'https://api.anthropic.com',
        anthropicApiKey: 'sk-ant-api03-test123456789',
      };

      const tokenEnv = {
        name: 'token-env',
        anthropicBaseUrl: 'https://custom.anthropic.com',
        anthropicAuthToken: 'test-auth-token-123456789',
      };

      // Add both environments
      await addEnvironment(apiEnv);
      await addEnvironment(tokenEnv);

      // Verify both exist and are correct
      const apiRetrieved = await getEnvironment('api-env');
      const tokenRetrieved = await getEnvironment('token-env');

      expect(apiRetrieved?.anthropicApiKey).toBe('sk-ant-api03-test123456789');
      expect(apiRetrieved?.anthropicAuthToken).toBeUndefined();

      expect(tokenRetrieved?.anthropicAuthToken).toBe('test-auth-token-123456789');
      expect(tokenRetrieved?.anthropicApiKey).toBeUndefined();

      // Verify both environments exist in the configuration
      const config = await loadConfig();
      const apiExists = config.environments.some(env => env.name === 'api-env');
      const tokenExists = config.environments.some(env => env.name === 'token-env');
      expect(apiExists).toBe(true);
      expect(tokenExists).toBe(true);
    });
  });
});