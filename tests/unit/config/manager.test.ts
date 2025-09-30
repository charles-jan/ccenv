import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock fs module
vi.mock('fs', () => ({
  promises: {
    access: vi.fn(),
    mkdir: vi.fn(),
    readFile: vi.fn(),
    writeFile: vi.fn(),
    unlink: vi.fn(),
  },
}));

// Mock os module
vi.mock('os', () => ({
  homedir: () => '/mock/home',
}));

import { promises as fs } from 'fs';
import {
  validateEnvironment,
  addEnvironment,
  getEnvironment,
  setCurrentEnvironment,
  loadConfig,
  saveConfig,
  loadPersistentEnvironment,
  savePersistentEnvironment,
  clearPersistentEnvironment,
} from '../../../src/config/manager.js';
import {
  validApiKeyEnvironment,
  validAuthTokenEnvironment,
  invalidBothEnvironment,
  invalidNeitherEnvironment,
  sampleConfig,
  emptyConfig,
} from '../../fixtures/test-environments.js';

// Get mock references
const mockFs = vi.mocked(fs);

// Helper functions
function mockConfigFile(config: any) {
  mockFs.readFile.mockResolvedValue(JSON.stringify(config));
}

function mockFileNotFound() {
  mockFs.readFile.mockRejectedValue(new Error('ENOENT: no such file or directory'));
  mockFs.access.mockRejectedValue(new Error('ENOENT: no such file or directory'));
}

function mockFileOperationsSuccess() {
  mockFs.access.mockResolvedValue(undefined);
  mockFs.mkdir.mockResolvedValue(undefined);
  mockFs.writeFile.mockResolvedValue(undefined);
  mockFs.unlink.mockResolvedValue(undefined);
}

function resetAllMocks() {
  vi.clearAllMocks();
}

describe('Config Manager', () => {
  beforeEach(() => {
    resetAllMocks();
    mockFileOperationsSuccess();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('validateEnvironment', () => {
    test('should accept valid API key environment', async () => {
      await expect(validateEnvironment(validApiKeyEnvironment)).resolves.toBeUndefined();
    });

    test('should accept valid auth token environment', async () => {
      await expect(validateEnvironment(validAuthTokenEnvironment)).resolves.toBeUndefined();
    });

    test('should reject environment with both API key and auth token', async () => {
      await expect(validateEnvironment(invalidBothEnvironment)).rejects.toThrow(
        'Environment cannot have both ANTHROPIC_API_KEY and ANTHROPIC_AUTH_TOKEN'
      );
    });

    test('should reject environment with neither API key nor auth token', async () => {
      await expect(validateEnvironment(invalidNeitherEnvironment)).rejects.toThrow(
        'Environment must have either ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN'
      );
    });
  });

  describe('loadConfig', () => {
    test('should load existing config file', async () => {
      mockConfigFile(sampleConfig);

      const config = await loadConfig();

      expect(config).toEqual(sampleConfig);
      expect(mockFs.readFile).toHaveBeenCalledWith('/mock/home/.ccenv/config.json', 'utf8');
    });

    test('should return empty config when file does not exist', async () => {
      mockFileNotFound();

      const config = await loadConfig();

      expect(config).toEqual(emptyConfig);
      expect(mockFs.mkdir).toHaveBeenCalledWith('/mock/home/.ccenv', { recursive: true });
    });
  });

  describe('saveConfig', () => {
    test('should save config to file', async () => {
      await saveConfig(sampleConfig);

      expect(mockFs.writeFile).toHaveBeenCalledWith(
        '/mock/home/.ccenv/config.json',
        JSON.stringify(sampleConfig, null, 2)
      );
    });
  });

  describe('addEnvironment', () => {
    test('should add new valid environment', async () => {
      mockConfigFile(emptyConfig);

      await addEnvironment(validApiKeyEnvironment);

      expect(mockFs.writeFile).toHaveBeenCalled();
      const savedConfig = JSON.parse(mockFs.writeFile.mock.calls[0][1] as string);
      expect(savedConfig.environments).toEqual([validApiKeyEnvironment]);
    });

    test('should update existing environment', async () => {
      mockConfigFile(sampleConfig);

      const updatedEnv = {
        ...validApiKeyEnvironment,
        anthropicBaseUrl: 'https://new-url.com',
      };

      await addEnvironment(updatedEnv);

      expect(mockFs.writeFile).toHaveBeenCalled();
      const savedConfig = JSON.parse(mockFs.writeFile.mock.calls[0][1] as string);
      const savedEnv = savedConfig.environments.find((env: any) => env.name === updatedEnv.name);
      expect(savedEnv.anthropicBaseUrl).toBe('https://new-url.com');
    });

    test('should reject invalid environment', async () => {
      mockConfigFile(emptyConfig);

      await expect(addEnvironment(invalidBothEnvironment)).rejects.toThrow(
        'Environment cannot have both ANTHROPIC_API_KEY and ANTHROPIC_AUTH_TOKEN'
      );

      expect(mockFs.writeFile).not.toHaveBeenCalled();
    });
  });

  describe('getEnvironment', () => {
    test('should return existing environment', async () => {
      mockConfigFile(sampleConfig);

      const env = await getEnvironment('test-api-key');

      expect(env).toEqual(validApiKeyEnvironment);
    });

    test('should return undefined for non-existent environment', async () => {
      mockConfigFile(sampleConfig);

      const env = await getEnvironment('non-existent');

      expect(env).toBeUndefined();
    });
  });

  describe('setCurrentEnvironment', () => {
    test('should set current environment for existing env', async () => {
      mockConfigFile(sampleConfig);

      await setCurrentEnvironment('test-auth-token');

      expect(mockFs.writeFile).toHaveBeenCalledTimes(2); // config.json and current_env
      const savedConfig = JSON.parse(mockFs.writeFile.mock.calls[0][1] as string);
      expect(savedConfig.currentEnvironment).toBe('test-auth-token');
    });

    test('should throw error for non-existent environment', async () => {
      mockConfigFile(sampleConfig);

      await expect(setCurrentEnvironment('non-existent')).rejects.toThrow(
        "Environment 'non-existent' not found"
      );
    });
  });

  describe('persistent environment', () => {
    test('should save and load persistent environment', async () => {
      await savePersistentEnvironment('test-env');

      expect(mockFs.writeFile).toHaveBeenCalledWith('/mock/home/.ccenv/current_env', 'test-env');

      mockFs.readFile.mockResolvedValue('test-env');
      const env = await loadPersistentEnvironment();

      expect(env).toBe('test-env');
    });

    test('should return undefined when persistent file does not exist', async () => {
      mockFileNotFound();

      const env = await loadPersistentEnvironment();

      expect(env).toBeUndefined();
    });

    test('should clear persistent environment', async () => {
      await clearPersistentEnvironment();

      expect(mockFs.unlink).toHaveBeenCalledWith('/mock/home/.ccenv/current_env');
    });
  });
});