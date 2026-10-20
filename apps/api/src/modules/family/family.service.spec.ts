import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getFamilyDirectory, listMembersAndDependents } from './family.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      query: {
        users: {
          findFirst: vi.fn(),
          findMany: vi.fn(),
        },
        dependents: {
          findMany: vi.fn(),
        },
      },
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      returning: vi.fn(),
    },
  };
});

describe('Family Service - getFamilyDirectory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return family members and dependents when user has familyId', async () => {
    vi.mocked((db.query.users.findFirst as any)).mockResolvedValueOnce({
      id: 'user-1',
      name: 'Alice',
      familyId: 'fam-1',
    });
    vi.mocked((db.query.users.findMany as any)).mockResolvedValueOnce([
      { id: 'user-1', name: 'Alice', familyId: 'fam-1' },
      { id: 'user-2', name: 'Bob', familyId: 'fam-1' },
    ]);
    vi.mocked((db.query.dependents.findMany as any)).mockResolvedValueOnce([
      { id: 'dep-1', name: 'Rex', type: 'pet', familyId: 'fam-1' },
    ]);

    const result = await getFamilyDirectory('user-1');

    expect(result.familyId).toBe('fam-1');
    expect(result.familyUsers).toHaveLength(2);
    expect(result.familyDeps).toHaveLength(1);
    expect(result.subjectMap.get('user-1')).toEqual({
      id: 'user-1',
      name: 'Alice',
      type: 'member',
    });
    expect(result.subjectMap.get('dep-1')).toEqual({
      id: 'dep-1',
      name: 'Rex',
      type: 'pet',
    });
  });

  it('should return only current user when user has no familyId', async () => {
    vi.mocked((db.query.users.findFirst as any)).mockResolvedValueOnce({
      id: 'user-solo',
      name: 'Solo User',
      familyId: null,
    });

    const result = await getFamilyDirectory('user-solo');

    expect(result.familyId).toBeNull();
    expect(result.familyUsers).toEqual([
      { id: 'user-solo', name: 'Solo User', familyId: null },
    ]);
    expect(result.familyDeps).toEqual([]);
    expect(result.subjectMap.get('user-solo')).toEqual({
      id: 'user-solo',
      name: 'Solo User',
      type: 'member',
    });
  });
});

describe('Family Service - Avatar Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should reject invalid photo mime type in updateMemberAvatar', async () => {
    vi.mocked((db.query.users.findFirst as any)).mockResolvedValueOnce({
      id: 'user-1',
      name: 'Alice',
      familyId: 'fam-1',
      avatarUrl: null,
    });

    const { updateMemberAvatar } = await import('./family.service.js');
    const result = await updateMemberAvatar('user-1', 'fam-1', {
      buffer: Buffer.from('fake'),
      filename: 'file.pdf',
      mimetype: 'application/pdf',
    });

    expect(result).toEqual({ error: 'invalid_type' });
  });

  it('should return null if member does not exist in updateMemberAvatar', async () => {
    vi.mocked((db.query.users.findFirst as any)).mockResolvedValueOnce(null);

    const { updateMemberAvatar } = await import('./family.service.js');
    const result = await updateMemberAvatar('user-nonexistent', 'fam-1', {
      buffer: Buffer.from('fake'),
      filename: 'photo.jpg',
      mimetype: 'image/jpeg',
    });

    expect(result).toBeNull();
  });

  it('should remove member avatar and return updated member', async () => {
    vi.mocked((db.query.users.findFirst as any)).mockResolvedValueOnce({
      id: 'user-1',
      name: 'Alice',
      familyId: 'fam-1',
      avatarUrl: '/uploads/avatars/old.jpg',
    });

    const mockReturning = vi.fn().mockResolvedValueOnce([
      { id: 'user-1', name: 'Alice', familyId: 'fam-1', avatarUrl: null },
    ]);
    vi.mocked((db.update as any)).mockReturnValueOnce({
      set: vi.fn().mockReturnValueOnce({
        where: vi.fn().mockReturnValueOnce({
          returning: mockReturning,
        }),
      }),
    });

    const { removeMemberAvatar } = await import('./family.service.js');
    const result = await removeMemberAvatar('user-1', 'fam-1');

    expect(result).toEqual({ id: 'user-1', name: 'Alice', familyId: 'fam-1', avatarUrl: null });
  });

  it('should save avatar photo and return relative upload url', async () => {
    const { saveAvatarPhoto, deleteAvatarFile } = await import('./family.service.js');
    const avatarUrl = await saveAvatarPhoto({
      buffer: Buffer.from('fake-avatar-data'),
      filename: 'perfil.png',
      mimetype: 'image/png',
    });

    expect(avatarUrl).toMatch(/^\/uploads\/avatars\/[a-f0-9-]+(\.png)$/);

    // Deve deletar sem lançar erro
    await expect(deleteAvatarFile(avatarUrl)).resolves.toBeUndefined();
    await expect(deleteAvatarFile(null)).resolves.toBeUndefined();
  });
});
