import Badge from '../ui/Badge';

const VISIBILITY_MAP = {
  private: { text: 'Private', variant: 'neutral' },
  department: { text: 'My Dept', variant: 'info' },
  selected_departments: { text: 'Selected Depts', variant: 'purple' },
  all_departments: { text: 'All Depts', variant: 'success' },
};

export default function VisibilityBadge({ visibility }) {
  const cfg = VISIBILITY_MAP[visibility] || VISIBILITY_MAP.department;
  return <Badge variant={cfg.variant}>{cfg.text}</Badge>;
}
