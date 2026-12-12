function idStr(ref) {
  if (!ref) return '';
  return String(ref._id || ref);
}

function canViewNote(note, user) {
  if (!note || note.isRemoved || !user) {
    return false;
  }

  const userId = idStr(user._id || user.id);
  const userDeptId = idStr(user.department);
  const ownerId = idStr(note.owner);

  if (ownerId && ownerId === userId) {
    return true;
  }

  switch (note.visibility) {
    case 'private':
      return false;
    case 'department':
      return idStr(note.department) === userDeptId;
    case 'selected_departments':
      return Array.isArray(note.allowedDepartments) &&
        note.allowedDepartments.some((dept) => idStr(dept) === userDeptId);
    case 'all_departments':
      return true;
    default:
      return false;
  }
}

function canModifyNote(note, user) {
  if (!note || note.isRemoved || !user) return false;
  const userId = idStr(user._id || user.id);
  const ownerId = idStr(note.owner);
  return Boolean(ownerId && ownerId === userId);
}

function buildVisibleNotesFilter(user) {
  const userId = user._id || user.id;
  const userDeptId = user.department?._id || user.department;

  return {
    isRemoved: false,
    $or: [
      { owner: userId },
      { visibility: 'all_departments' },
      { visibility: 'department', department: userDeptId },
      { visibility: 'selected_departments', allowedDepartments: userDeptId },
    ],
  };
}

module.exports = {
  canViewNote,
  canModifyNote,
  buildVisibleNotesFilter,
};
