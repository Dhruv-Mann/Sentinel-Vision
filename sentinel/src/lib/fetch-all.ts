const PAGE_SIZE = 1000;

interface PageResult<Row> {
  data: Row[] | null;
  error: { message: string } | null;
  count: number | null;
}

/**
 * Read every row of a query. Supabase returns at most 1,000 rows per request
 * and doesn't say that it stopped, which would quietly undercount views.
 *
 * Order the query oldest first: rows added while paging then land at the end
 * instead of shifting the pages.
 */
export async function fetchAll<Row>(
  getPage: (from: number, to: number) => PromiseLike<PageResult<Row>>,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error, count } = await getPage(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data?.length || rows.length >= (count ?? 0)) return rows;
  }
}
