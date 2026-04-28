import { describe, expect, it, vi } from 'vitest';
import { GetMyselfUseCase } from './get-myself.use-case.js';
import type { JiraUser } from '../../../domain/entities/jira-user.entity.js';
import type { IJiraRepository } from '../../ports/jira-repository.port.js';

describe('GetMyselfUseCase', () => {
  it('should return the current authenticated user from repository', async () => {
    const expected: JiraUser = {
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

    const jiraRepository: IJiraRepository = {
      getWorklogs: vi.fn(),
      getMyself: vi.fn().mockResolvedValue(expected),
    };

    const useCase = new GetMyselfUseCase(jiraRepository);
    const result = await useCase.execute();

    expect(result).toEqual(expected);
    expect(jiraRepository.getMyself).toHaveBeenCalledOnce();
  });
});
