export type ReleasedWorktree = {
  workspaceId: string
  finalHead: string
  mergedCommit: string
}

export type ReleasedWorktreeCleanup = {
  contains: (ancestor: string, descendant: string) => Promise<boolean>
  inspect: (id: string) => Promise<{ head: string; clean: boolean; pushed: boolean; active: boolean }>
  // Must fence worker admission and recheck the inspected state inside the removal lock.
  removeIdleUnchanged: (id: string, head: string) => Promise<boolean>
}

export async function retireReleasedWorktree(
  ticket: ReleasedWorktree,
  verifiedReleaseCommit: string,
  deps: ReleasedWorktreeCleanup
): Promise<boolean> {
  if (!(await deps.contains(ticket.mergedCommit, verifiedReleaseCommit))) {
    return false
  }
  const current = await deps.inspect(ticket.workspaceId)
  if (current.head !== ticket.finalHead || !current.clean || !current.pushed || current.active) {
    return false
  }
  return deps.removeIdleUnchanged(ticket.workspaceId, ticket.finalHead)
}
