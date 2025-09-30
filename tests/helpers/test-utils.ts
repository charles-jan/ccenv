import { vi } from 'vitest';
import { promises as fs } from 'fs';
import { Config } from '../../src/types.js';

// Mock file system operations
export const mockFs = {
  access: vi.fn(),
  mkdir: vi.fn(),
  readFile: vi.fn(),
  writeFile: vi.fn(),
  unlink: vi.fn(),
};

// Helper to mock a config file
export function mockConfigFile(config: Config) {
  mockFs.readFile.mockResolvedValue(JSON.stringify(config));
}

// Helper to mock file not found
export function mockFileNotFound() {
  mockFs.readFile.mockRejectedValue(new Error('ENOENT: no such file or directory'));
  mockFs.access.mockRejectedValue(new Error('ENOENT: no such file or directory'));
}

// Helper to mock successful file operations
export function mockFileOperationsSuccess() {
  mockFs.access.mockResolvedValue(undefined);
  mockFs.mkdir.mockResolvedValue(undefined);
  mockFs.writeFile.mockResolvedValue(undefined);
  mockFs.unlink.mockResolvedValue(undefined);
}

// Mock console methods for CLI testing
export const mockConsole = {
  log: vi.fn(),
  error: vi.fn(),
};

// Helper to capture console output
export function captureConsoleOutput() {
  const logs: string[] = [];
  const errors: string[] = [];

  mockConsole.log.mockImplementation((message: string) => {
    logs.push(message);
  });

  mockConsole.error.mockImplementation((message: string) => {
    errors.push(message);
  });

  return { logs, errors };
}

// Reset all mocks
export function resetAllMocks() {
  vi.clearAllMocks();
  Object.values(mockFs).forEach(mock => mock.mockReset());
  Object.values(mockConsole).forEach(mock => mock.mockReset());
}