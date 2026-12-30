/** Hook dùng chung cho các công cụ file nén: mở file trong ArchiveSession, giữ phiên, tự mở lại nếu worker đã bị huỷ. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { FileKind, Locale } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { ArchiveSession } from './client';
import { describeArchiveError } from './strings';
import type { OpenResult } from './protocol';

export interface OpenedArchive {
  file: File;
  kind: FileKind;
  info: OpenResult;
}

export function useArchive(locale: Locale) {
  const [opened, setOpened] = useState<OpenedArchive | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const session = useRef<ArchiveSession | null>(null);
  const alive = useRef(true);

  useEffect(
    () => () => {
      alive.current = false;
      session.current?.dispose();
    },
    [],
  );

  const open = async (files: CheckedFile[]) => {
    const f = files[0];
    if (!f) return;
    session.current?.dispose();
    const s = new ArchiveSession();
    session.current = s;
    setOpened(null);
    setError(null);
    setOpening(true);
    try {
      const info = await s.open(f.file, f.kind);
      if (alive.current && session.current === s) setOpened({ file: f.file, kind: f.kind, info });
    } catch (e) {
      s.dispose();
      if (alive.current && session.current === s) setError(describeArchiveError(e, locale, f.file.name));
    } finally {
      if (alive.current) setOpening(false);
    }
  };

  const clear = () => {
    session.current?.dispose();
    session.current = null;
    setOpened(null);
    setError(null);
  };

  /** Phiên đang mở; nếu worker đã bị huỷ (quá giờ, hết bộ nhớ) thì tạo lại và mở lại file. */
  const ensureSession = async (): Promise<ArchiveSession> => {
    if (session.current?.alive) return session.current;
    if (!opened) throw new Error('no archive');
    const s = new ArchiveSession();
    session.current = s;
    await s.open(opened.file, opened.kind);
    return s;
  };

  return { opened, opening, error, open, clear, ensureSession, alive };
}
