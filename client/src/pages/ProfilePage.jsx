import { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { changePassword } from '../api/authApi';
import AlertBanner from '../components/ui/AlertBanner';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card, { CardContent, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

export default function ProfilePage() {
  const { user } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const data = await changePassword(form);
      setSuccess(data.message);
      toast.success(data.message);
      setForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      const apiErr = err.response?.data;
      const msg = apiErr?.details?.[0]?.message || apiErr?.error || 'Password update failed.';
      setError(msg);
      toast.error(msg, 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile &amp; Security
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Your personal details are private. Other users only see your name and department.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar name={user.name} size="lg" />
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{user.name}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="dept">{user.department?.code}</Badge>
                <Badge variant="neutral" className="capitalize">
                  {user.role.replace('_', ' ')}
                </Badge>
                <Badge variant="success" className="capitalize">
                  {user.status}
                </Badge>
              </div>
            </div>
          </div>

          <dl className="grid gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Department
              </dt>
              <dd className="mt-1 text-sm font-semibold dept-text">
                {user.department?.code} — {user.department?.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Privacy Policy
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Email &amp; session metadata hidden
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="Change Password"
          subtitle="Updating your password rotates all active refresh sessions."
          action={<KeyRound className="h-5 w-5 dept-text" />}
        />
        <CardContent>
          <div className="mb-4 space-y-2">
            <AlertBanner type="error" message={error} />
            <AlertBanner type="success" message={success} />
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <Input
              id="cur-pass"
              label="Current Password"
              type={showCurrent ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <Input
              id="new-pass"
              label="New Password"
              type={showNew ? 'text' : 'password'}
              required
              minLength={10}
              autoComplete="new-password"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              helperText="Minimum 10 characters including uppercase, lowercase, number, and special symbol."
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <Button type="submit" loading={submitting}>
              {submitting ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
