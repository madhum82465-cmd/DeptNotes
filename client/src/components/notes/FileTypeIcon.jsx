import { FileSpreadsheet, FileText, Presentation } from 'lucide-react';

const TYPE_STYLES = {
  '.pdf': {
    label: 'PDF',
    icon: FileText,
    box: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    pill: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  },
  '.ppt': {
    label: 'PPT',
    icon: Presentation,
    box: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    pill: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
  '.pptx': {
    label: 'PPTX',
    icon: Presentation,
    box: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    pill: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
  '.doc': {
    label: 'DOC',
    icon: FileSpreadsheet,
    box: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    pill: 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  },
  '.docx': {
    label: 'DOCX',
    icon: FileSpreadsheet,
    box: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    pill: 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  },
};

export default function FileTypeIcon({ extension = '.pdf', showLabel = true }) {
  const ext = String(extension).toLowerCase();
  const cfg = TYPE_STYLES[ext] || TYPE_STYLES['.pdf'];
  const Icon = cfg.icon;

  return (
    <div className="inline-flex items-center gap-2">
      <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${cfg.box}`}>
        <Icon className="h-4 w-4" />
      </span>
      {showLabel && (
        <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${cfg.pill}`}>
          {cfg.label}
        </span>
      )}
    </div>
  );
}
