import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchDepartments } from '../api/departmentsApi';
import AuthSplitLayout from '../components/layout/AuthSplitLayout';
import AlertBanner from '../components/ui/AlertBanner';
import Button from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    departmentId: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchDepartments()
      .then((list) => {
        setDepartments(list);
        if (list.length > 0) {
          setForm((prev) => ({ ...prev, departmentId: prev.departmentId || list[0]._id }));
        }
      })
      .catch(() => setError('Failed to load departments.'))
      .finally(() => setLoadingDepts(false));
  }, []);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const validateClient = () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Enter at least 2 characters.';
    if (!form.email.includes('@')) errs.email = 'Enter a valid email address.';
    if (form.password.length < 10) {
      errs.password = 'Must be at least 10 characters with upper, lower, number, and symbol.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!validateClient()) return;

    setSubmitting(true);
    try {
      const data = await register(form);
      setSuccess(data.message);
      toast.success('Registration submitted for administrator approval.');
      setForm((prev) => ({ ...prev, name: '', email: '', password: '' }));
      setFieldErrors({});
    } catch (err) {
      const apiErr = err.response?.data;
      const msg = apiErr?.details?.[0]?.message || apiErr?.error || 'Registration failed.';
      setError(msg);
      toast.error(msg, 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Create an account"
      subtitle="New accounts remain pending until approved by your HOD or Super Admin."
    >
      <div className="mb-4 space-y-2">
        <AlertBanner type="error" message={error} />
        <AlertBanner type="success" message={success} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="reg-name"
          label="Full Name"
          type="text"
          required
          minLength={2}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          error={fieldErrors.name}
          placeholder="Aarav Sharma"
        />

        <Input
          id="reg-email"
          label="College Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          error={fieldErrors.email}
          placeholder="aarav@college.edu"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            id="reg-role"
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
          </Select>

          <Select
            id="reg-dept"
            label="Department"
            required
            disabled={loadingDepts || departments.length === 0}
            value={form.departmentId}
            onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
          >
            {departments.map((dept) => (
              <option key={dept._id} value={dept._id}>
                {dept.code} — {dept.name}
              </option>
            ))}
          </Select>
        </div>

        <Input
          id="reg-password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          required
          minLength={10}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          error={fieldErrors.password}
          helperText="Min 10 chars with uppercase, lowercase, number, and special symbol."
          placeholder="Create a strong password"
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <Button
          type="submit"
          loading={submitting}
          disabled={loadingDepts}
          className="w-full"
          size="lg"
        >
          <UserPlus className="h-4 w-4" />
          {submitting ? 'Submitting...' : 'Request Account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
        Already approved?{' '}
        <Link to="/login" className="font-semibold dept-text hover:underline">
          Sign in
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
