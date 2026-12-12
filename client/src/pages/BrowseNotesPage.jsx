import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import { fetchDepartments } from '../api/departmentsApi';
import { fetchNotes } from '../api/notesApi';
import FileTypeIcon from '../components/notes/FileTypeIcon';
import VisibilityBadge from '../components/notes/VisibilityBadge';
import AlertBanner from '../components/ui/AlertBanner';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card, { CardContent } from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import { Input, Select } from '../components/ui/Input';
import { CardGridSkeleton } from '../components/ui/Skeleton';

const PAGE_SIZE = 9;

export default function BrowseNotesPage() {
  const [notes, setNotes] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [fileTypeFilter, setFileTypeFilter] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    Promise.all([fetchNotes(), fetchDepartments().catch(() => [])])
      .then(([notesList, deptsList]) => {
        setNotes(notesList);
        setDepartments(deptsList);
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load notes.'))
      .finally(() => setLoading(false));
  }, []);

  const subjects = useMemo(() => {
    const set = new Set(notes.map((n) => n.subject).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (departmentFilter !== 'all' && n.department?.code !== departmentFilter) {
        return false;
      }
      if (subjectFilter && n.subject !== subjectFilter) {
        return false;
      }
      if (semesterFilter !== 'all' && String(n.semester) !== semesterFilter) {
        return false;
      }
      if (fileTypeFilter !== 'all') {
        const ext = n.file?.extension?.toLowerCase() || '';
        if (fileTypeFilter === 'pdf' && ext !== '.pdf') return false;
        if (fileTypeFilter === 'ppt' && ext !== '.ppt' && ext !== '.pptx') return false;
        if (fileTypeFilter === 'doc' && ext !== '.doc' && ext !== '.docx') return false;
      }
      if (q) {
        const haystack = [n.title, n.subject, n.description, ...(n.tags || [])]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [notes, search, departmentFilter, subjectFilter, semesterFilter, fileTypeFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, departmentFilter, subjectFilter, semesterFilter, fileTypeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredNotes.length / PAGE_SIZE));
  const paginatedNotes = filteredNotes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    departmentFilter !== 'all' ||
    Boolean(subjectFilter) ||
    semesterFilter !== 'all' ||
    fileTypeFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setDepartmentFilter('all');
    setSubjectFilter('');
    setSemesterFilter('all');
    setFileTypeFilter('all');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Browse Study Notes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Showing only documents your account is authorized to access.
          </p>
        </div>

        <Link
          to="/upload"
          className="inline-flex items-center justify-center gap-2 rounded-xl dept-bg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
        >
          <Upload className="h-4 w-4" />
          Upload Note
        </Link>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <label htmlFor="notes-search" className="sr-only">
                Search notes
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="notes-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, subject, or tags..."
                  className="pl-10"
                />
              </div>
            </div>

            <Select
              id="filter-dept"
              aria-label="Filter by department"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d.code}>
                  {d.code} — {d.name}
                </option>
              ))}
            </Select>

            <Select
              id="filter-subject"
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
            >
              <option value="">All Subjects</option>
              {subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </Select>

            <Select
              id="filter-sem"
              aria-label="Filter by semester"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
            >
              <option value="all">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={String(s)}>
                  Semester {s}
                </option>
              ))}
            </Select>

            <Select
              id="filter-type"
              aria-label="Filter by file type"
              value={fileTypeFilter}
              onChange={(e) => setFileTypeFilter(e.target.value)}
            >
              <option value="all">All File Types</option>
              <option value="pdf">PDF (.pdf)</option>
              <option value="ppt">PowerPoint (.ppt/.pptx)</option>
              <option value="doc">Word (.doc/.docx)</option>
            </Select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing <strong className="text-slate-700 dark:text-slate-200">{filteredNotes.length}</strong>{' '}
              {filteredNotes.length === 1 ? 'note' : 'notes'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-semibold dept-text hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      <AlertBanner type="error" message={error} />

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : paginatedNotes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={hasActiveFilters ? 'No matching notes found' : 'No notes available yet'}
          description={
            hasActiveFilters
              ? 'Try clearing or adjusting your search and filter criteria.'
              : 'Upload your first PDF, PowerPoint, or Word document to share with your department.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={resetFilters}>
                <RotateCcw className="h-4 w-4" />
                Clear Filters
              </Button>
            ) : (
              <Link
                to="/upload"
                className="inline-flex items-center gap-2 rounded-xl dept-bg px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Upload className="h-4 w-4" />
                Upload Note
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedNotes.map((note) => (
              <Link
                key={note.id}
                to={`/notes/${note.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <FileTypeIcon extension={note.file.extension} />
                    <VisibilityBadge visibility={note.visibility} />
                  </div>

                  <h2 className="mt-3.5 line-clamp-2 text-base font-bold text-slate-900 group-hover:dept-text dark:text-white">
                    {note.title}
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Badge variant="neutral" className="font-medium">
                      {note.department?.code}
                    </Badge>
                    <span>·</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {note.subject}
                    </span>
                    <span>·</span>
                    <span>Sem {note.semester}</span>
                  </div>

                  {note.description && (
                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {note.description}
                    </p>
                  )}

                  {note.tags?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {note.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <span className="truncate">By {note.owner?.name || 'Unknown'}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-medium">
                    <Download className="h-3.5 w-3.5" />
                    {note.downloadCount}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
              aria-label="Pagination"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page <strong className="text-slate-800 dark:text-slate-200">{page}</strong> of{' '}
                <strong className="text-slate-800 dark:text-slate-200">{totalPages}</strong>
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
