import inquirer from 'inquirer';
import chalk from 'chalk';
import { addEnvironment } from '../config/manager.js';
import { Environment } from '../types.js';

export async function addCommand(name: string): Promise<void> {
  try {
    console.log(chalk.blue(`Adding new environment: ${name}`));
    
    const baseUrlAnswer = await inquirer.prompt([
      {
        type: 'input',
        name: 'anthropicBaseUrl',
        message: 'ANTHROPIC_BASE_URL:',
        default: 'https://api.anthropic.com',
        validate: (input: string) => {
          if (!input.trim()) return 'Base URL is required';
          try {
            new URL(input);
            return true;
          } catch {
            return 'Please enter a valid URL';
          }
        }
      }
    ]);

    const authMethodAnswer = await inquirer.prompt([
      {
        type: 'list',
        name: 'authMethod',
        message: 'Choose authentication method:',
        choices: [
          { name: 'API Key (ANTHROPIC_API_KEY)', value: 'apiKey' },
          { name: 'Auth Token (ANTHROPIC_AUTH_TOKEN)', value: 'authToken' }
        ]
      }
    ]);

    let authAnswers;
    if (authMethodAnswer.authMethod === 'apiKey') {
      authAnswers = await inquirer.prompt([
        {
          type: 'password',
          name: 'anthropicApiKey',
          message: 'ANTHROPIC_API_KEY:',
          mask: '*',
          validate: (input: string) => {
            if (!input.trim()) return 'API key is required';
            if (!input.startsWith('sk-')) return 'API key should start with "sk-"';
            return true;
          }
        }
      ]);
    } else {
      authAnswers = await inquirer.prompt([
        {
          type: 'password',
          name: 'anthropicAuthToken',
          message: 'ANTHROPIC_AUTH_TOKEN:',
          mask: '*',
          validate: (input: string) => {
            if (!input.trim()) return 'Auth token is required';
            if (input.length < 10) return 'Auth token appears to be too short (minimum 10 characters)';
            return true;
          }
        }
      ]);
    }

    const answers = { ...baseUrlAnswer, ...authAnswers };

    const environment: Environment = {
      name,
      anthropicBaseUrl: answers.anthropicBaseUrl,
      ...((answers as any).anthropicApiKey && { anthropicApiKey: (answers as any).anthropicApiKey }),
      ...((answers as any).anthropicAuthToken && { anthropicAuthToken: (answers as any).anthropicAuthToken })
    };

    await addEnvironment(environment);
    console.log(chalk.green(`✓ Environment '${name}' added successfully`));
    
  } catch (error) {
    console.error(chalk.red(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
    process.exit(1);
  }
}