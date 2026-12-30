/**
 * Định dạng SQL bằng thư viện sql-formatter (chỉ nạp các phương ngữ dùng tới) và rút gọn SQL
 * bằng bộ quét tự viết: bỏ chú thích, gộp khoảng trắng, KHÔNG đụng tới chuỗi và tên trong nháy.
 */
import {
  bigquery,
  formatDialect,
  mariadb,
  mysql,
  plsql,
  postgresql,
  snowflake,
  sql,
  sqlite,
  transactsql,
  type KeywordCase,
} from 'sql-formatter';

export const DIALECTS = {
  sql: { label: 'SQL chuẩn', labelEn: 'Standard SQL', d: sql },
  mysql: { label: 'MySQL', labelEn: 'MySQL', d: mysql },
  mariadb: { label: 'MariaDB', labelEn: 'MariaDB', d: mariadb },
  postgresql: { label: 'PostgreSQL', labelEn: 'PostgreSQL', d: postgresql },
  sqlite: { label: 'SQLite', labelEn: 'SQLite', d: sqlite },
  transactsql: { label: 'SQL Server (T-SQL)', labelEn: 'SQL Server (T-SQL)', d: transactsql },
  plsql: { label: 'Oracle (PL/SQL)', labelEn: 'Oracle (PL/SQL)', d: plsql },
  bigquery: { label: 'BigQuery', labelEn: 'BigQuery', d: bigquery },
  snowflake: { label: 'Snowflake', labelEn: 'Snowflake', d: snowflake },
} as const;

export type DialectId = keyof typeof DIALECTS;
export const DIALECT_IDS = Object.keys(DIALECTS) as DialectId[];
export const KEYWORD_CASES: KeywordCase[] = ['upper', 'lower', 'preserve'];
export type Indent = '2' | '4' | 'tab';
export const INDENTS: Indent[] = ['2', '4', 'tab'];

export interface SqlOptions {
  dialect: DialectId;
  keywordCase: KeywordCase;
  indent: Indent;
}

export class SqlFormatError extends Error {
  constructor(
    message: string,
    public line: number | null,
    public col: number | null,
  ) {
    super(message);
  }
}

export function formatSql(src: string, o: SqlOptions): string {
  try {
    return formatDialect(src, {
      dialect: DIALECTS[o.dialect].d,
      keywordCase: o.keywordCase,
      dataTypeCase: o.keywordCase,
      functionCase: o.keywordCase,
      tabWidth: o.indent === '4' ? 4 : 2,
      useTabs: o.indent === 'tab',
      linesBetweenQueries: 1,
    });
  } catch (e) {
    throw toSqlError(e);
  }
}

/** Lấy dòng đầu thông báo lỗi của sql-formatter và vị trí dòng/cột (nếu có). */
export function toSqlError(e: unknown): SqlFormatError {
  const msg = String((e as Error)?.message ?? e);
  const first = msg.split('\n')[0]!.trim();
  const m = /line (\d+) column (\d+)/i.exec(first);
  return new SqlFormatError(first.slice(0, 300), m ? Number(m[1]) : null, m ? Number(m[2]) : null);
}

/**
 * Rút gọn SQL: bỏ chú thích -- và /* *\/ (giữ gợi ý /*! … *\/ và /*+ … *\/), gộp mọi khoảng trắng thành
 * một dấu cách, bỏ dấu cách quanh , ( ) ; — nội dung trong '…', "…", `…` (và […] với T-SQL) giữ nguyên.
 */
export function minifySql(src: string, dialect: DialectId = 'sql'): string {
  let out = '';
  let pendingSpace = false;
  const s = src;
  const n = s.length;
  const push = (t: string) => {
    if (pendingSpace && out && !/[\s,(;]$/.test(out) && !/^[,);]/.test(t)) out += ' ';
    pendingSpace = false;
    out += t;
  };
  let i = 0;
  while (i < n) {
    const c = s[i]!;
    const two = s.slice(i, i + 2);
    if (two === '--' || (c === '#' && (dialect === 'mysql' || dialect === 'mariadb'))) {
      const e = s.indexOf('\n', i);
      i = e < 0 ? n : e + 1;
      pendingSpace = true;
      continue;
    }
    if (two === '/*') {
      const e = s.indexOf('*/', i + 2);
      const end = e < 0 ? n : e + 2;
      const third = s[i + 2];
      if (third === '!' || third === '+') push(s.slice(i, end));
      else pendingSpace = true;
      i = end;
      continue;
    }
    if (/\s/.test(c)) {
      pendingSpace = true;
      i++;
      continue;
    }
    const close = c === "'" || c === '"' || c === '`' ? c : c === '[' && dialect === 'transactsql' ? ']' : '';
    if (close) {
      let j = i + 1;
      for (; j < n; j++) {
        if (s[j] === '\\' && close === "'" && (dialect === 'mysql' || dialect === 'mariadb')) {
          j++;
          continue;
        }
        if (s[j] === close) {
          if (s[j + 1] === close) {
            j++;
            continue;
          }
          break;
        }
      }
      push(s.slice(i, Math.min(n, j + 1)));
      i = j + 1;
      continue;
    }
    // Dollar-quoted string của PostgreSQL: $tag$ … $tag$
    if (c === '$' && dialect === 'postgresql') {
      const m = /^\$[A-Za-z_]*\$/.exec(s.slice(i, i + 64));
      if (m) {
        const e = s.indexOf(m[0], i + m[0].length);
        const end = e < 0 ? n : e + m[0].length;
        push(s.slice(i, end));
        i = end;
        continue;
      }
    }
    if (c === ',' || c === ')' || c === ';' || c === '(') {
      // Bỏ dấu cách trước , ) ; nhưng giữ trước "(" nếu ngay sau một từ khoá như IN, VALUES.
      if (c === '(') push(c);
      else {
        pendingSpace = false;
        out += c;
      }
      i++;
      continue;
    }
    let j = i + 1;
    while (j < n && !/[\s,();'"`[$]/.test(s[j]!) && s.slice(j, j + 2) !== '--' && s.slice(j, j + 2) !== '/*') j++;
    push(s.slice(i, j));
    i = j;
  }
  return out.trim();
}
