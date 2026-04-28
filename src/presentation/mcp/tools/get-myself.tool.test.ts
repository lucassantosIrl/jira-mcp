import { describe, expect, it, vi } from 'vitest';
import { JiraApiError } from '../../../domain/errors/jira-api.error.js';
import type { JiraUser } from '../../../domain/entities/jira-user.entity.js';
import type { GetMyselfUseCase } from '../../../application/use-cases/get-myself/get-myself.use-case.js';
import { GetMyselfTool } from './get-myself.tool.js';

const sampleUser: JiraUser = {
  self: 'https://example.atlassian.net/rest/api/3/user?accountId=abc',
  accountId: 'abc',
  accountType: 'atlassian',
  emailAddress: 'user@example.com',
  displayName: 'Test User',
  active: true,
  timeZone: 'America/Sao_Paulo',
  locale: 'pt_BR',
  groups: { size: 0, items: [] },
  applicationRoles: { size: 0, items: [] },
  expand: 'groups,applicationRoles',
};

function makeMockUseCase(
  implementation: () => Promise<JiraUser> = () => Promise.resolve(sampleUser),
): GetMyselfUseCase {
  return {
    execute: vi.fn().mockImplementation(implementation),
  } as unknown as GetMyselfUseCase;
}

describe('GetMyselfTool', () => {
  it('should return JSON result on success', async () => {
    const tool = new GetMyselfTool(makeMockUseCase());
    const result = await tool.handle({});

    expect(result.isError).toBeUndefined();
    const firstContent = result.content[0] as { type: string; text: string } | undefined;
    const parsed = JSON.parse(firstContent?.text ?? '{}') as JiraUser;
    expect(parsed.accountId).toBe('abc');
    expect(parsed.emailAddress).toBe('user@example.com');
  });

  it('should accept undefined input', async () => {
    const tool = new GetMyselfTool(makeMockUseCase());
    const result = await tool.handle(undefined);

    expect(result.isError).toBeUndefined();
  });

  it('should return validation error for unexpected input properties', async () => {
    const tool = new GetMyselfTool(makeMockUseCase());
    const result = await tool.handle({ foo: 'bar' });

    expect(result.isError).toBe(true);
    const firstContent = result.content[0] as { type: string; text: string } | undefined;
    const parsed = JSON.parse(firstContent?.text ?? '{}') as { error: string };
    expect(parsed.error).toContain('Unrecognized key');
  });

  it('should return Jira API error message for JiraApiError', async () => {
    const tool = new GetMyselfTool(
      makeMockUseCase(() => Promise.reject(new JiraApiError('Unauthorized', 401))),
    );
    const result = await tool.handle({});

    expect(result.isError).toBe(true);
    const firstContent = result.content[0] as { type: string; text: string } | undefined;
    const parsed = JSON.parse(firstContent?.text ?? '{}') as { error: string };
    expect(parsed.error).toContain('HTTP 401');
  });
});
