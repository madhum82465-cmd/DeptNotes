import { BookOpen, FileCheck2, Lock, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'Department-Scoped Access',
    desc: 'Every note respects strict server-side visibility rules across departments.',
  },
  {
    icon: FileCheck2,
    title: 'Academic Formats Only',
    desc: 'PDF, PowerPoint, and Word documents verified by real magic-byte inspection.',
  },
  {
    icon: Lock,
    title: 'Private Server Vault',
    desc: 'No public URLs—previews and downloads stream through authenticated checks.',
  },
];

export default function AuthSplitLayout({ title, subtitle, children }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="relative flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="absolute right-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
      </button>

      {/* Branded Side Panel */}
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full opacity-25 blur-3xl dept-bg"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl dept-bg text-white shadow-lg">
            <BookOpen className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xl font-bold tracking-tight">DeptNotes</p>
            <p className="text-xs text-slate-400">College Inter-Department Study Platform</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <div>
            <h2 className="text-3xl font-bold leading-tight tracking-tight">
              Share academic notes securely across departments.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Built for students, faculty, and department heads with verified uploads, private storage, and full auditability.
            </p>
          </div>

          <div className="space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-300">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          DeptNotes Academic Security Architecture
        </p>
      </div>

      {/* Form Column */}
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl dept-bg text-white">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">DeptNotes</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Secure Academic Sharing</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
