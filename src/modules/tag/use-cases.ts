import type { TagRepository } from "./repository";
import type { CreateTagInput, Tag, UpdateTagInput } from "./types";

export async function listTags(repo: TagRepository, userId: string): Promise<Tag[]> {
    return repo.list(userId);
}

export async function createTag(repo: TagRepository, input: CreateTagInput): Promise<Tag> {
    return repo.create(input);
}

/**
 * Atualiza uma tag do usuário. Retorna null se a tag não existir
 * ou pertencer a outro usuário.
 */
export async function updateTag(
    repo: TagRepository,
    userId: string,
    input: UpdateTagInput,
): Promise<Tag | null> {
    const existing = await repo.findById(input.id);
    if (!existing || existing.userId !== userId) return null;
    return repo.update({
        id: existing.id,
        name: input.name ?? existing.name,
        color: input.color ?? existing.color,
    });
}

/**
 * Remove uma tag do usuário. Retorna false se a tag não existir
 * ou pertencer a outro usuário.
 */
export async function deleteTag(repo: TagRepository, userId: string, id: string): Promise<boolean> {
    const existing = await repo.findById(id);
    if (!existing || existing.userId !== userId) return false;
    await repo.delete(id);
    return true;
}
