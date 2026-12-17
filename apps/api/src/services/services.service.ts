import { Injectable } from '@nestjs/common';
import { type Service } from '@incident/shared';
import { WorkspaceContext } from '../common/workspace-context';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspace: WorkspaceContext,
  ) {}

  list(): Promise<Service[]> {
    return this.prisma.service.findMany({
      where: { workspaceId: this.workspace.id },
      select: { id: true, name: true, status: true },
      orderBy: { name: 'asc' },
    });
  }
}
