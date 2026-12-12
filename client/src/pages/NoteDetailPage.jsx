import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  FileText,
  Flag,
  Layers,
} from 'lucide-react';
import { downloadNoteFile, fetchNoteById, fetchNotePreviewBlob } from '../api/notesApi';
import { useToast } from '../context/ToastContext';
import FileTypeIcon from '../components/notes/FileTypeIcon';
import VisibilityBadge from '../components/notes/VisibilityBadge';
import AlertBanner from '../components/ui/AlertBanner';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card, { CardContent, CardHeader } from '../components/ui/Card';
import { Select, Textarea } from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';

export default function NoteDetailPage() {
  const { id } = useParams();
  const toast = useToast();

  const [note, setNote] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('inappropriate');
  const [reportComment, setReportComment] = useState('');

  useEffect(() => {
    let active = true;
    let createdUrl = '';

    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchNoteById(id);
        if (!active) return;
        setNote(data);

        if (data.file.canPreviewInBrowser) {
          setPreviewLoading(true);
          try {
            const blob = await fetchNotePreviewBlob(id);
            if (!active) return;
            createdUrl = URL.createObjectURL(blob);
            setPreviewUrl(createdUrl);
          } catch {
            // Keep metadata visible even if preview fails
          } finally {
            if (active) setPreviewLoading(false);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Note not found or you do not have access.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [id]);

  const handleDownload = async () => {
    if (!note) return;
    setDownloading(true);
    try {
      await downloadNoteFile(note.id, note.file.originalName);
      setNote((prev) => (prev ? { ...prev, downloadCount: prev.downloadCount + 1 } : prev));
      toast.success(`Downloaded ${note.file.originalName}`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to download file.';
      setError(msg);
      toast.error(msg, 'Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const handleReportSubmit = (e) => {
    e.preventDefault();
    setReportOpen(false);
    setReportComment('');
    toast.info(
      'Content reporting will be connected to the Admin moderation queue in Phase E.',
      'Report preview'
    );
  };

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Skeleton className="h-[620px] w-full rounded-2xl" />
        </div>
        <div className="lg:col-span-5">
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="space-y-4">
        <Link
          to="/browse"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to notes
        </Link>
        <AlertBanner type="error" message={error || 'Note not found'} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/browse"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse Notes
        </Link>
      </div>

      {note.flaggedForReview && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">Flagged for Administrator Review</p>
            <p className="mt-0.5 text-xs">
              {note.flagReason || 'Content appears mostly image-based.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Preview Column */}
        <Card className="lg:col-span-7 overflow-hidden">
          <CardHeader
            title="Secure Document Preview"
            subtitle="Streamed via authenticated permission check"
            action={<FileTypeIcon extension={note.file.extension} />}
          />
          <CardContent className="p-4">
            {note.file.canPreviewInBrowser ? (
              previewLoading ? (
                <Skeleton className="h-[640px] w-full rounded-xl" />
              ) : previewUrl ? (
                <iframe
                  src={previewUrl}
                  title={`Preview of ${note.title}`}
                  className="h-[640px] w-full rounded-xl border border-slate-200 bg-white dark:border-slate-800"
                />
              ) : (
                <AlertBanner
                  type="error"
                  message="Unable to render PDF preview. Use the Download button on the right."
                />
              )
            ) : (
              <div className="flex h-80 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 text-center dark:border-slate-700 dark:bg-slate-950/60">
                <FileText className="h-10 w-10 text-slate-400" />
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  In-browser preview is available for PDF files only.
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                  Use the Download button to open this {note.file.extension.toUpperCase()} document securely on your device.
                </p>
                <Button onClick={handleDownload} loading={downloading} className="mt-5">
                  <Download className="h-4 w-4" />
                  Download {note.file.extension.toUpperCase()}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Details Column */}
        <div className="space-y-5 lg:col-span-5">
          <Card>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <VisibilityBadge visibility={note.visibility} />
                <Badge variant="dept">{note.department?.code}</Badge>
                <Badge variant="neutral">Semester {note.semester}</Badge>
              </div>

              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {note.title}
                </h1>
                <p className="mt-1 text-sm font-medium dept-text">{note.subject}</p>
              </div>

              {note.description && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {note.description}
                </p>
              )}

              {note.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {note.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                <Avatar name={note.owner?.name || 'User'} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {note.owner?.name || 'Unknown'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {note.owner?.department?.code || note.department?.code} Department
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 p-3.5 text-xs dark:border-slate-800">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Original File</dt>
                  <dd className="mt-0.5 truncate font-semibold text-slate-900 dark:text-white">
                    {note.file.originalName}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">File Size</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {(note.file.sizeBytes / 1024).toFixed(1)} KB
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Downloads</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {note.downloadCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Version</dt>
                  <dd className="mt-0.5 inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white">
                    <Layers className="h-3 w-3" />v{note.currentVersion || 1}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button onClick={handleDownload} loading={downloading} className="flex-1" size="lg">
                  <Download className="h-4 w-4" />
                  {downloading ? 'Downloading...' : 'Download File'}
                </Button>
                <Button variant="secondary" onClick={() => setReportOpen(true)} size="lg">
                  <Flag className="h-4 w-4" />
                  Report
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Study Note"
        subtitle="Help administrators keep academic materials accurate and safe."
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <Select
            id="report-reason"
            label="Reason"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
          >
            <option value="inappropriate">Inappropriate or non-academic content</option>
            <option value="copyright">Copyright concern</option>
            <option value="wrong_subject">Wrong subject or department</option>
            <option value="spam_or_images">Image-only scan or spam</option>
            <option value="other">Other</option>
          </Select>

          <Textarea
            id="report-comment"
            label="Additional Details"
            rows={3}
            value={reportComment}
            onChange={(e) => setReportComment(e.target.value)}
            placeholder="Describe the issue briefly..."
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger">
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
