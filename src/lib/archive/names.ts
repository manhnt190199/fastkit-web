/** Tên file nén: bỏ đuôi (kể cả đuôi kép .tar.gz), dựng cây thư mục để hiển thị. */
import type { EntryInfo } from './protocol';

const ARCHIVE_EXT = /\.(tar\.gz|tar\.bz2|tar\.xz|tgz|tbz2?|txz|zip|rar|7z|tar|gz|gzip|bz2|xz)$/i;

/** "bao-cao.tar.gz" → "bao-cao". */
export function stripArchiveExt(name: string): string {
  return name.replace(ARCHIVE_EXT, '') || name;
}

export interface TreeDir {
  name: string;
  /** Đường dẫn đầy đủ của thư mục ('' = gốc). */
  path: string;
  dirs: TreeDir[];
  files: EntryInfo[];
  /** Tổng số file bên trong (mọi cấp). */
  count: number;
  /** Tổng dung lượng đã biết bên trong. */
  size: number;
  /** Index của mọi file bên trong (mọi cấp). */
  indices: number[];
}

/** Dựng cây từ danh sách mục (đường dẫn đã làm sạch). Dùng Map, không dùng object theo tên (tránh "__proto__"). */
export function buildTree(entries: EntryInfo[]): TreeDir {
  const root: TreeDir = { name: '', path: '', dirs: [], files: [], count: 0, size: 0, indices: [] };
  const index = new Map<string, TreeDir>([['', root]]);
  for (const e of entries) {
    const segs = e.path.split('/');
    segs.pop();
    let cur = root;
    let p = '';
    for (const s of segs) {
      p = p ? `${p}/${s}` : s;
      let d = index.get(p);
      if (!d) {
        d = { name: s, path: p, dirs: [], files: [], count: 0, size: 0, indices: [] };
        index.set(p, d);
        cur.dirs.push(d);
      }
      cur = d;
    }
    cur.files.push(e);
  }
  const finish = (d: TreeDir): void => {
    d.dirs.sort((a, b) => a.name.localeCompare(b.name));
    d.files.sort((a, b) => a.path.localeCompare(b.path));
    for (const c of d.dirs) finish(c);
    d.indices = [...d.dirs.flatMap((c) => c.indices), ...d.files.map((f) => f.index)];
    d.count = d.indices.length;
    d.size = d.dirs.reduce((a, c) => a + c.size, 0) + d.files.reduce((a, f) => a + Math.max(0, f.size), 0);
  };
  finish(root);
  return root;
}

/** Nếu mọi file nằm trong đúng một thư mục gốc → bỏ qua cấp đó khi hiển thị. */
export function singleRoot(root: TreeDir): TreeDir {
  return root.files.length === 0 && root.dirs.length === 1 ? root.dirs[0]! : root;
}
