import { Global, Module } from '@nestjs/common';
import { WorkspaceContext } from './workspace-context';

@Global()
@Module({
  providers: [WorkspaceContext],
  exports: [WorkspaceContext],
})
export class CommonModule {}
