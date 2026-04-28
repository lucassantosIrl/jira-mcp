import type { IJiraRepository } from '../../ports/jira-repository.port.js';
import type { GetMyselfOutput } from './get-myself.dto.js';

export class GetMyselfUseCase {
  constructor(private readonly jiraRepository: IJiraRepository) {}

  async execute(): Promise<GetMyselfOutput> {
    return this.jiraRepository.getMyself();
  }
}
