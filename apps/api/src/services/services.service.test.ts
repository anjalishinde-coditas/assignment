import { describe, expect, it, vi } from 'vitest';
import { type WorkspaceContext } from '../common/workspace-context';
import { type PrismaService } from '../prisma/prisma.service';
import { ServicesService } from './services.service';

describe('ServicesService.list (FR-1.4)', () => {
  it('returns only this workspace’s services, by name, with public fields only', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = { service: { findMany } } as unknown as PrismaService;
    await new ServicesService(prisma, { id: 'ws-1' } as WorkspaceContext).list();

    expect(findMany).toHaveBeenCalledWith({
      where: { workspaceId: 'ws-1' },
      select: { id: true, name: true, status: true },
      orderBy: { name: 'asc' },
    });
  });
});
