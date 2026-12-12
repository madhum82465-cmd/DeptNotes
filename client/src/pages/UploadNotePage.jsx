import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  FileUp,
  Globe2,
  Lock,
  ShieldCheck,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import { fetchDepartments } from '../api/departmentsApi';
import { uploadNote } from '../api/notesApi';
import { useToast } from '../context/ToastContext';
import AlertBanner from '../components/ui/AlertBanner';
import Button from '../components/ui/Button';
import Card, { CardContent, CardHeader } from '../components/ui/Card';
import { Input, Select, Textarea } from '../components/ui/Input';

const ALLOWED_EXTS = ['.pdf', '.ppt', '.pptx', '.doc', '.docx'];
const MAX_SIZE_BYTES = 20 * 1024 * 1024;

const VISIBILITY_OPTIONS = [
  {
    value: 'private',
    label: 'Private (Only Me)',
    description: 'Only your account can view or download this document.',
    icon: Lock,
  },
  {
    value: 'department',
    label: 'My Department Only',
    description: 'Shared with approved students and faculty in your department.',
    icon: Building2,
  },
  {
    value: 'selected_departments',
    label: 'Selected Departments',
    description: 'Choose specific partner departments permitted to access this note.',
    icon: Users,
  },
  {
    value: 'all_departments',
    label: 'All Departments',
    description: 'Accessible to every approved user across all college departments.',
    icon: Globe2,
  },
];

export default function UploadNotePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    title: '',
    subject: '',
    semester: '1',
    tags: '',
    description: '',
    visibility: 'department',
    allowedDepartments: [],
  });
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchDepartments()
      .then(setDepartments)
      .catch(() => setError('Failed to load departments.'));
  }, []);

  const acceptFile = (chosen) => {
    setError('');
    if (!chosen) {
      setFile(null);
      return;
    }
    const lower = chosen.name.toLowerCase();
    const hasAllowedExt = ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
    if (!hasAllowedExt) {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      const msg = 'Invalid file type. Allowed types only: .pdf, .ppt, .pptx, .doc, .docx (no images).';
      setError(msg);
      toast.error(msg, 'File rejected');
      return;
    }
    if (chosen.size > MAX_SIZE_BYTES) {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      const msg = 'File exceeds the 20 MB maximum size limit.';
      setError(msg);
      toast.error(msg, 'File too large');
      return;
    }
    setFile(chosen);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) acceptFile(dropped);
  };

  const toggleDept = (deptId) => {
    setForm((prev) => {
      const exists = prev.allowedDepartments.includes(deptId);
      return {
        ...prev,
        allowedDepartments: exists
          ? prev.allowedDepartments.filter((id) => id !== deptId)
          : [...prev.allowedDepartments, deptId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Please select or drop a PDF, PowerPoint, or Word document to upload.');
      return;
    }
    if (form.visibility === 'selected_departments' && form.allowedDepartments.length === 0) {
      setError('Please select at least one department for Selected Departments visibility.');
      return;
    }

    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('subject', form.subject);
    fd.append('semester', form.semester);
    fd.append('tags', form.tags);
    fd.append('description', form.description);
    fd.append('visibility', form.visibility);
    if (form.visibility === 'selected_departments') {
      fd.append('allowedDepartments', JSON.stringify(form.allowedDepartments));
    }
    fd.append('file', file);

    setSubmitting(true);
    setProgress(0);
    try {
      const created = await uploadNote(fd, (evt) => {
        if (evt.total) {
          setProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      });
      toast.success('Note validated and uploaded securely!');
      navigate(`/notes/${created.id}`);
    } catch (err) {
      const apiErr = err.response?.data;
      const msg = apiErr?.details?.[0]?.message || apiErr?.error || 'Upload failed.';
      setError(msg);
      toast.error(msg, 'Upload rejected');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Upload Study Note
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Documents are verified by file signature and stored in a private vault.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Document Details & Access Policy"
          subtitle="Allowed formats: .pdf, .ppt, .pptx, .doc, .docx · Maximum size: 20 MB"
        />
        <CardContent>
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 dept-text" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                Strict Academic Document Policy
              </p>
              <p className="mt-0.5">
                Only <span className="font-mono font-semibold">.pdf, .ppt, .pptx, .doc, .docx</span> up to{' '}
                <span className="font-semibold">20 MB</span> are accepted. Photos and image files (including renamed images) are rejected automatically.
              </p>
            </div>
          </div>

          <div className="mb-5">
            <AlertBanner type="error" message={error} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Drag & Drop File Zone */}
            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Document File
              </span>
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
                  dragging
                    ? 'border-[var(--dept-accent)] bg-blue-50/60 dark:bg-slate-800'
                    : 'border-slate-300 bg-slate-50/70 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-950/60 dark:hover:border-slate-600'
                }`}
              >
                <input
                  ref={fileInputRef}
                  id="note-file"
                  type="file"
                  accept=".pdf,.ppt,.pptx,.doc,.docx"
                  onChange={(e) => acceptFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl dept-bg text-white shadow-sm">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  Drag &amp; drop your file here, or <span className="dept-text underline">browse</span>
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Accepted: .pdf, .ppt, .pptx, .doc, .docx · Max 20 MB · No images
                </p>
              </div>

              {file && (
                <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="truncate font-medium text-slate-900 dark:text-white">
                      {file.name}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                      ({(file.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    aria-label="Remove selected file"
                    className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <Input
              id="note-title"
              label="Note Title"
              type="text"
              required
              minLength={3}
              maxLength={150}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Unit 3: Operating Systems — Deadlocks & Memory"
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="note-subject"
                label="Subject"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Operating Systems"
              />

              <Select
                id="note-semester"
                label="Semester"
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </Select>
            </div>

            <Input
              id="note-tags"
              label="Tags (comma-separated)"
              type="text"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="deadlocks, paging, exam-prep"
            />

            <Textarea
              id="note-desc"
              label="Description"
              rows={3}
              maxLength={2000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Topics covered, textbook references, or lecture dates..."
            />

            {/* Visibility Selector */}
            <fieldset>
              <legend className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Visibility &amp; Access Control
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {VISIBILITY_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = form.visibility === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                        active
                          ? 'border-[var(--dept-accent)] bg-blue-50/40 ring-1 ring-[var(--dept-accent)] dark:bg-slate-800/80'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name="visibility"
                        value={opt.value}
                        checked={active}
                        onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                        className="mt-1"
                      />
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                          <Icon className="h-3.5 w-3.5 dept-text" />
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {opt.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {form.visibility === 'selected_departments' && (
              <fieldset className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <legend className="px-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Choose Allowed Departments
                </legend>
                <div className="mt-1 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {departments.map((d) => (
                    <label
                      key={d._id}
                      className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200"
                    >
                      <input
                        type="checkbox"
                        checked={form.allowedDepartments.includes(d._id)}
                        onChange={() => toggleDept(d._id)}
                        className="rounded border-slate-300"
                      />
                      <span>{d.code}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {submitting && (
              <div className="space-y-1.5" aria-live="polite">
                <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>{progress < 100 ? 'Uploading document...' : 'Verifying file signature...'}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full dept-bg transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <Button type="submit" loading={submitting} size="lg" className="w-full">
              <FileUp className="h-4 w-4" />
              {submitting ? 'Validating & Uploading...' : 'Upload Note'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
