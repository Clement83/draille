'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { dragHasFiles, setPendingImport, trackFiles } from '@/lib/tracks/pending-import';

/**
 * Dropping GPX / KML / KMZ files anywhere on the map opens the import page with them already analysed.
 * Signed-in users only (the caller mounts it). Listens on the window so the map canvas, panels and markers all accept the drop.
 */
export function MapFileDrop() {
  const t = useTranslations('explorer');
  const router = useRouter();
  const [over, setOver] = useState(false);
  const depth = useRef(0);

  useEffect(() => {
    const enter = (e: DragEvent) => {
      if (!dragHasFiles(e.dataTransfer?.types)) return;
      e.preventDefault();
      depth.current += 1;
      setOver(true);
    };
    const overHandler = (e: DragEvent) => {
      if (!dragHasFiles(e.dataTransfer?.types)) return;
      e.preventDefault(); // without it the browser opens the file instead of dropping it
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    };
    const leave = (e: DragEvent) => {
      if (!dragHasFiles(e.dataTransfer?.types)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setOver(false);
    };
    const drop = (e: DragEvent) => {
      if (!dragHasFiles(e.dataTransfer?.types)) return;
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      const files = trackFiles(Array.from(e.dataTransfer?.files ?? []));
      if (!files.length) {
        toast.error(t('dropNotTrack'));
        return;
      }
      setPendingImport(files);
      router.push('/importer');
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragover', overHandler);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragover', overHandler);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, [router, t]);

  if (!over) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-primary/10 p-6">
      <div className="floating flex items-center gap-3 rounded-2xl border-2 border-dashed border-primary px-6 py-4 font-medium">
        <Upload aria-hidden className="size-[18px] text-primary" strokeWidth={1.75} />
        {t('dropToImport')}
      </div>
    </div>
  );
}
