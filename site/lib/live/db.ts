// 서버 창구 하나(LiveDb). 화면·자료 함수는 이 모양만 안다 — 진짜는 Supabase 클라이언트(lib/auth 가 만든 것),
// 시험은 가짜 클라이언트 또는 PGlite(진짜 SQL)를 끼운다. RPC·표 이름은 lib/live/api.ts 한곳에만 적는다.
// 비밀 열쇠는 쓰지 않는다: 브라우저의 로그인 세션(공개 열쇠 + 내 JWT)으로만 부르고, 서버 RLS·RPC 가 다시 확인한다.

export type DbError = { message: string; code?: string; hint?: string; details?: string };
export type DbResult<T> = { data: T | null; error: DbError | null };

export type FilterOp = "eq" | "neq" | "in" | "gt" | "gte" | "lt" | "lte" | "is" | "like";
export type Filter = { col: string; op: FilterOp; value: unknown };
export type QuerySpec = {
  select: string;
  filters?: Filter[];
  order?: { col: string; ascending: boolean };
  limit?: number;
};

export type ChangeSpec = { table: string; event: "INSERT" | "UPDATE"; filter?: string };

export interface LiveDb {
  rpc<T>(fn: string, args?: Record<string, unknown>): Promise<DbResult<T>>;
  query<T>(table: string, spec: QuerySpec): Promise<DbResult<T[]>>;
  /** 열 권한이 열린 표에만(신고 chat_reports · 차단 blocks). 그 밖의 쓰기는 모두 RPC. */
  insert(table: string, row: Record<string, unknown>): Promise<DbResult<null>>;
  /** 내 차단 줄을 지울 때만(blocks 의 규칙이 내 줄만 허락). 시험용 가짜에는 없어도 된다. */
  remove?(table: string, match: Record<string, string>): Promise<DbResult<null>>;
  /** 새 줄 알림(Supabase Realtime). 끊을 때 부르는 함수를 돌려준다. 없으면(시험) 아무것도 안 함. */
  /** 비공개 통의 파일(톡 사진). 시험용 가짜에는 없어도 된다. */
  upload?(bucket: string, path: string, file: Blob): Promise<DbResult<null>>;
  signedUrl?(bucket: string, path: string, seconds: number): Promise<string | null>;
  listen(name: string, spec: ChangeSpec, onRow: (row: Record<string, unknown>) => void, onStatus?: (status: string) => void): () => void;
}

// ── supabase-js 클라이언트 → LiveDb ──
// supabase-js 2.119.2 의 쓰는 부분만 적은 모양(시험에서 가짜로 흉내 내기 쉽게).
type PgBuilder = PromiseLike<{ data: unknown; error: DbError | null }> & {
  eq(col: string, value: unknown): PgBuilder;
  neq(col: string, value: unknown): PgBuilder;
  in(col: string, values: readonly unknown[]): PgBuilder;
  gt(col: string, value: unknown): PgBuilder;
  gte(col: string, value: unknown): PgBuilder;
  lt(col: string, value: unknown): PgBuilder;
  lte(col: string, value: unknown): PgBuilder;
  is(col: string, value: unknown): PgBuilder;
  like(col: string, pattern: string): PgBuilder;
  order(col: string, options: { ascending: boolean }): PgBuilder;
  limit(count: number): PgBuilder;
};
type Channel = {
  on(type: "postgres_changes", filter: Record<string, unknown>, callback: (payload: { new: Record<string, unknown> }) => void): Channel;
  subscribe(callback?: (status: string) => void): Channel;
};
export type SupabaseLike = {
  rpc(fn: string, args?: Record<string, unknown>): PromiseLike<{ data: unknown; error: DbError | null }>;
  from(table: string): { select(columns: string): PgBuilder; insert(row: Record<string, unknown>): PromiseLike<{ error: DbError | null }>; delete?(): PgBuilder };
  channel(name: string): Channel;
  removeChannel(channel: Channel): unknown;
  storage?: { from(bucket: string): {
    upload(path: string, file: Blob, options: { contentType: string; cacheControl: string }): PromiseLike<{ error: { message: string } | null }>;
    createSignedUrl(path: string, seconds: number): PromiseLike<{ data: { signedUrl: string } | null }>;
  } };
};

function cleanError(error: DbError | null | undefined): DbError | null {
  if (!error) return null;
  return { message: String(error.message ?? "unknown"), code: error.code || undefined, hint: error.hint || undefined, details: error.details || undefined };
}

export function liveDbFromClient(client: SupabaseLike): LiveDb {
  return {
    async rpc<T>(fn: string, args?: Record<string, unknown>) {
      try {
        const { data, error } = await client.rpc(fn, args ?? {});
        return { data: (error ? null : (data ?? null)) as T | null, error: cleanError(error) };
      } catch (thrown) {
        return { data: null, error: { message: thrown instanceof Error ? thrown.message : "network", code: "NETWORK" } };
      }
    },
    async query<T>(table: string, spec: QuerySpec) {
      try {
        let builder = client.from(table).select(spec.select);
        for (const filter of spec.filters ?? []) {
          builder = filter.op === "in" ? builder.in(filter.col, filter.value as unknown[]) : filter.op === "like" ? builder.like(filter.col, String(filter.value)) : builder[filter.op](filter.col, filter.value);
        }
        if (spec.order) builder = builder.order(spec.order.col, { ascending: spec.order.ascending });
        if (spec.limit) builder = builder.limit(spec.limit);
        const { data, error } = await builder;
        return { data: (error ? null : (data ?? [])) as T[] | null, error: cleanError(error) };
      } catch (thrown) {
        return { data: null, error: { message: thrown instanceof Error ? thrown.message : "network", code: "NETWORK" } };
      }
    },
    async insert(table: string, row: Record<string, unknown>) {
      try {
        const { error } = await client.from(table).insert(row);
        return { data: null, error: cleanError(error) };
      } catch (thrown) {
        return { data: null, error: { message: thrown instanceof Error ? thrown.message : "network", code: "NETWORK" } };
      }
    },
    async remove(table: string, match: Record<string, string>) {
      try {
        let builder = client.from(table).delete?.();
        if (!builder || !Object.keys(match).length) return { data: null, error: { message: "FEATURE_OFF" } };
        for (const [col, value] of Object.entries(match)) builder = builder.eq(col, value);
        return { data: null, error: cleanError((await builder).error) };
      } catch (thrown) {
        return { data: null, error: { message: thrown instanceof Error ? thrown.message : "network", code: "NETWORK" } };
      }
    },
    async upload(bucket, path, file) {
      try {
        const result = await client.storage?.from(bucket).upload(path, file, { contentType: file.type, cacheControl: "3600" });
        return { data: null, error: result ? cleanError(result.error) : { message: "FEATURE_OFF" } };
      } catch (thrown) {
        return { data: null, error: { message: thrown instanceof Error ? thrown.message : "network", code: "NETWORK" } };
      }
    },
    async signedUrl(bucket, path, seconds) {
      try { return (await client.storage?.from(bucket).createSignedUrl(path, seconds))?.data?.signedUrl ?? null; } catch { return null; }
    },
    listen(name, spec, onRow, onStatus) {
      const channel = client
        .channel(name)
        .on("postgres_changes", { event: spec.event, schema: "public", table: spec.table, ...(spec.filter ? { filter: spec.filter } : {}) }, (payload) => onRow(payload.new))
        .subscribe((status) => onStatus?.(status));
      return () => { void client.removeChannel(channel); };
    },
  };
}
