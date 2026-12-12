import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  FileUp,
  FolderUp,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchNotes } from '../api/notesApi';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import Card, { CardContent, CardHeader } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import FileTypeIcon from '../components/notes/FileTypeIcon';
import VisibilityBadge from '../components/notes/VisibilityBadge';

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'hod' || user?.role === 'super_admin';
  const [notes, setNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(true);

  useEffect(() => {
    fetchNotes()
      .then(setNotes)
      .catch(() => setNotes([]))
      .finally(() => setLoadingNotes(false));
  }, []);

  const myUploadsCount = notes.filter((n) => n.isOwner).length;
  const recentNotes = notes.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <Card>
        <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <Avatar name={user.name} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="dept">
                  <Building2 className="h-3 w-3" />
                  {user.department?.code} · {user.department?.name}
                </Badge>
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Welcome back, {user.name}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Access verified academic documents scoped to your department and permissions.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/browse"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <BookOpen className="h-4 w-4" />
              Browse Notes
            </Link>
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 rounded-xl dept-bg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              <FileUp className="h-4 w-4" />
              Upload Note
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Panel
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Account summary">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Account Status
              </p>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2.5 text-2xl font-bold capitalize text-emerald-600 dark:text-emerald-400">
              {user.status}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Protected via httpOnly JWT &amp; CSRF cookies
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Department Scope
              </p>
              <Building2 className="h-4 w-4 dept-text" />
            </div>
            <p className="mt-2.5 text-2xl font-bold dept-text">{user.department?.code}</p>
            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
              {user.department?.name}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Role Permissions
              </p>
              <ShieldCheck className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            </div>
            <p className="mt-2.5 text-2xl font-bold capitalize text-slate-900 dark:text-white">
              {user.role.replace('_', ' ')}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Enforced server-side on every route
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                My Uploads
              </p>
              <FolderUp className="h-4 w-4 dept-text" />
            </div>
            {loadingNotes ? (
              <Skeleton className="mt-3 h-8 w-16" />
            ) : (
              <p className="mt-2.5 text-2xl font-bold text-slate-900 dark:text-white">
                {myUploadsCount}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Across {notes.length} accessible notes
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Recent Notes */}
      <Card>
        <CardHeader
          title="Recent Accessible Notes"
          subtitle="Latest study material available to your department"
          action={
            <Link
              to="/browse"
              className="inline-flex items-center gap-1 text-xs font-semibold dept-text hover:underline"
            >
              View all notes
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <CardContent>
          {loadingNotes ? (
            <div className="grid gap-4 md:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : recentNotes.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No notes uploaded yet. Start by uploading your first PDF, PowerPoint, or Word note.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {recentNotes.map((note) => (
                <Link
                  key={note.id}
                  to={`/notes/${note.id}`}
                  className="group rounded-xl border border-slate-200 p-4 transition hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-800/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <FileTypeIcon extension={note.file.extension} />
                    <VisibilityBadge visibility={note.visibility} />
                  </div>
                  <h3 className="mt-3 line-clamp-1 text-sm font-bold text-slate-900 group-hover:dept-text dark:text-white">
                    {note.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {note.subject} · Sem {note.semester} · {note.department?.code}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
