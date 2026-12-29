// The database answers with at most 1,000 rows a request and says nothing
// when there were more. The shared wax list passed 1,000 on 11 December 2026,
// and the rest went missing from the search, Wax details and the waxes to buy.

export const PAGE = 1000;

type Reply<T> = { data: T[] | null; error: { message: string } | null };

/**
 * Every row of a read, however long. `page` builds the same query each time
 * and must end with .order() on a unique column and .range(from, to): with no
 * order, two requests may repeat a row and skip another. The first two are
 * sent together, as the shared list needs both.
 */
export async function allRows<T>(page: (from: number, to: number) => PromiseLike<Reply<T>>, size = PAGE): Promise<Reply<T>> {
  const at = (n: number) => page(n * size, (n + 1) * size - 1);
  const rows: T[] = [];
  let replies: Reply<T>[] = await Promise.all([at(0), at(1)]);
  for (let next = 2; ; next++) {
    for (const { data, error } of replies) {
      if (error) return { data: null, error };
      rows.push(...(data ?? []));
      if ((data ?? []).length < size) return { data: rows, error: null };
    }
    replies = [await at(next)];
  }
}
