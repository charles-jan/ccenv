import { Environment, Config } from '../../src/types.js';

export const validApiKeyEnvironment: Environment = {
  name: 'test-api-key',
  anthropicBaseUrl: 'https://api.anthropic.com',
  anthropicApiKey: 'sk-ant-api03-test123456789',
};

export const validAuthTokenEnvironment: Environment = {
  name: 'test-auth-token',
  anthropicBaseUrl: 'https://api.anthropic.com',
  anthropicAuthToken: 'test-auth-token-123456789',
};

export const invalidBothEnvironment: Environment = {
  name: 'test-invalid-both',
  anthropicBaseUrl: 'https://api.anthropic.com',
  anthropicApiKey: 'sk-ant-api03-test123456789',
  anthropicAuthToken: 'test-auth-token-123456789',
};

export const invalidNeitherEnvironment: Environment = {
  name: 'test-invalid-neither',
  anthropicBaseUrl: 'https://api.anthropic.com',
};

export const sampleConfig: Config = {
  environments: [validApiKeyEnvironment, validAuthTokenEnvironment],
  currentEnvironment: 'test-api-key',
};

export const emptyConfig: Config = {
  environments: [],
  currentEnvironment: undefined,
};