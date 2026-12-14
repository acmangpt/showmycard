/** Throw if any row belongs to someone other than the session user. */
export function assertRowsOwned<T extends { user_id: string }>(rows: T[], userId: string): T[] {
  for (const row of rows) {
    if (row.user_id !== userId) throw new Error("Not allowed");
  }
  return rows;
}

export function sameOwner(rowUserId: string | undefined, userId: string): boolean {
  return rowUserId === userId;
}
