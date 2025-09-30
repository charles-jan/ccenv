import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { exec } from 'child_process';
import { promisify } from 'util';
import { promises as fs } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

const execAsync = promisify(exec);

describe('CLI Workflow Integration Tests', () => {
  let testConfigDir: string;
  let originalHome: string;

  beforeEach(async () => {
    // Create temporary directory for test config
    testConfigDir = await fs.mkdtemp(join(tmpdir(), 'ccenv-test-'));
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

  test('should show help when no arguments provided', async () => {
    const { stdout } = await execAsync('node dist/index.js --help');

    expect(stdout).toContain('Claude Code environment variable switcher');
    expect(stdout).toContain('add <name>');
    expect(stdout).toContain('list');
    expect(stdout).toContain('use');
    expect(stdout).toContain('current');
  });

  test('should show empty list when no environments configured', async () => {
    const { stdout } = await execAsync('node dist/index.js list');

    expect(stdout).toContain('No environments configured');
    expect(stdout).toContain('Use "ccenv add <name>"');
  });

  test('should handle current command when no environment is set', async () => {
    const { stdout } = await execAsync('node dist/index.js current');

    expect(stdout).toContain('No environment is currently active');
  });

  test('should handle current --export when no environment is set', async () => {
    const { stdout } = await execAsync('node dist/index.js current --export');

    // Should be silent when no environment is set in export mode
    expect(stdout).toBe('');
  });

  test('should show version information', async () => {
    const { stdout } = await execAsync('node dist/index.js --version');

    expect(stdout).toMatch(/\d+\.\d+\.\d+/); // Version format x.y.z
  });

  // Test with manually created config to verify file operations
  test('should read existing config file', async () => {
    const configDir = join(testConfigDir, '.ccenv');
    await fs.mkdir(configDir, { recursive: true });

    const config = {
      environments: [
        {
          name: 'test-env',
          anthropicBaseUrl: 'https://api.anthropic.com',
          anthropicApiKey: 'sk-test-key-123456789'
        }
      ],
      currentEnvironment: 'test-env'
    };

    await fs.writeFile(join(configDir, 'config.json'), JSON.stringify(config, null, 2));
    await fs.writeFile(join(configDir, 'current_env'), 'test-env');

    // Test list command
    const { stdout: listOutput } = await execAsync('node dist/index.js list');
    expect(listOutput).toContain('test-env');
    expect(listOutput).toContain('API Key: sk-test...');

    // Test current command
    const { stdout: currentOutput } = await execAsync('node dist/index.js current');
    expect(currentOutput).toContain('Current environment: test-env');

    // Test current --export command
    const { stdout: exportOutput } = await execAsync('node dist/index.js current --export');
    expect(exportOutput).toContain('export ANTHROPIC_BASE_URL="https://api.anthropic.com"');
    expect(exportOutput).toContain('export ANTHROPIC_API_KEY="sk-test-key-123456789"');
    expect(exportOutput).toContain('unset ANTHROPIC_AUTH_TOKEN');
  });

  test('should handle auth token environment correctly', async () => {
    const configDir = join(testConfigDir, '.ccenv');
    await fs.mkdir(configDir, { recursive: true });

    const config = {
      environments: [
        {
          name: 'auth-token-env',
          anthropicBaseUrl: 'https://api.anthropic.com',
          anthropicAuthToken: 'auth-token-123456789'
        }
      ],
      currentEnvironment: 'auth-token-env'
    };

    await fs.writeFile(join(configDir, 'config.json'), JSON.stringify(config, null, 2));
    await fs.writeFile(join(configDir, 'current_env'), 'auth-token-env');

    // Test list command shows auth token
    const { stdout: listOutput } = await execAsync('node dist/index.js list');
    expect(listOutput).toContain('auth-token-env');
    expect(listOutput).toContain('Auth Token: auth-to...');

    // Test current --export with auth token
    const { stdout: exportOutput } = await execAsync('node dist/index.js current --export');
    expect(exportOutput).toContain('export ANTHROPIC_AUTH_TOKEN="auth-token-123456789"');
    expect(exportOutput).toContain('unset ANTHROPIC_API_KEY');
  });

  test('should handle use command with --source flag', async () => {
    const configDir = join(testConfigDir, '.ccenv');
    await fs.mkdir(configDir, { recursive: true });

    const config = {
      environments: [
        {
          name: 'api-env',
          anthropicBaseUrl: 'https://api.anthropic.com',
          anthropicApiKey: 'sk-api-key-123'
        },
        {
          name: 'token-env',
          anthropicBaseUrl: 'https://custom.com',
          anthropicAuthToken: 'token-123'
        }
      ],
      currentEnvironment: 'api-env'
    };

    await fs.writeFile(join(configDir, 'config.json'), JSON.stringify(config, null, 2));

    // Test switching to API key environment
    const { stdout: apiOutput } = await execAsync('node dist/index.js use api-env --source');
    expect(apiOutput).toContain('export ANTHROPIC_API_KEY="sk-api-key-123"');
    expect(apiOutput).toContain('unset ANTHROPIC_AUTH_TOKEN');
    expect(apiOutput).toContain('✓ Applied ccenv environment: api-env');

    // Test switching to auth token environment
    const { stdout: tokenOutput } = await execAsync('node dist/index.js use token-env --source');
    expect(tokenOutput).toContain('export ANTHROPIC_AUTH_TOKEN="token-123"');
    expect(tokenOutput).toContain('unset ANTHROPIC_API_KEY');
    expect(tokenOutput).toContain('✓ Applied ccenv environment: token-env');
  });

  test('should handle init command correctly', async () => {
    const configDir = join(testConfigDir, '.ccenv');
    await fs.mkdir(configDir, { recursive: true });

    const config = {
      environments: [
        {
          name: 'init-test',
          anthropicBaseUrl: 'https://init.test.com',
          anthropicAuthToken: 'init-token-123'
        }
      ],
      currentEnvironment: 'init-test'
    };

    await fs.writeFile(join(configDir, 'config.json'), JSON.stringify(config, null, 2));
    await fs.writeFile(join(configDir, 'current_env'), 'init-test');

    // Test init command
    const { stdout } = await execAsync('node dist/index.js init');
    expect(stdout).toContain('export ANTHROPIC_BASE_URL="https://init.test.com"');
    expect(stdout).toContain('export ANTHROPIC_AUTH_TOKEN="init-token-123"');
    expect(stdout).toContain('unset ANTHROPIC_API_KEY');
  });

  test('should handle init --shell command', async () => {
    const { stdout } = await execAsync('node dist/index.js init --shell');

    expect(stdout).toContain('ccenv shell integration');
    expect(stdout).toContain('export CCENV_SHELL_INTEGRATION=true');
    expect(stdout).toContain('ccenv() {');
    expect(stdout).toContain('use');
  });
});