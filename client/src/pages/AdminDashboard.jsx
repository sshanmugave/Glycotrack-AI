import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserPlus,
  Stethoscope,
  User,
  ShieldCheck,
  Search,
  Edit3,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import AdminUserModal from '../components/AdminUserModal';
import {
  PageHeader,
  Card,
  CardHeader,
  StatCard,
  Badge,
  Button,
  Input,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
  PageSkeleton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import { formatDate, extractErrorMessage } from '../utils/helpers';

const ROLE_BADGE = {
  patient: { variant: 'success', label: 'Patient' },
  doctor: { variant: 'teal', label: 'Doctor' },
  admin: { variant: 'warning', label: 'Admin' },
};

export default function AdminDashboard() {
  const { user: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ total: 0, patients: 0, doctors: 0, admins: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [roleFilter, setRoleFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [initialRole, setInitialRole] = useState('patient');
  const [editingUser, setEditingUser] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (roleFilter !== 'all') params.role = roleFilter;
      if (searchTerm.trim()) params.search = searchTerm.trim();

      const { data } = await adminService.listUsers(params);
      setUsers(data?.users || []);
      setStats(data?.stats || { total: 0, patients: 0, doctors: 0, admins: 0 });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load user directory.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, searchTerm]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreateModal = (role = 'patient') => {
    setEditingUser(null);
    setInitialRole(role);
    setModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteUser(deleteTarget.id);
      toast.success('Account removed.');
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to remove account.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout title="Admin Console">
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={loadUsers} />}

        <PageHeader
          title="User Provisioning & Directory"
          description="Create and manage Patient and Doctor accounts. Only administrators can provision platform access."
          actions={
            <>
              <Button
                variant="secondary"
                icon={Stethoscope}
                onClick={() => openCreateModal('doctor')}
              >
                Create Doctor
              </Button>
              <Button icon={UserPlus} onClick={() => openCreateModal('patient')}>
                Create Patient
              </Button>
            </>
          }
        />

        {loading && stats.total === 0 ? (
          <PageSkeleton cards={4} showChart={false} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Total Accounts"
                value={stats.total}
                meta="Active registered users"
                icon={Users}
                tone="neutral"
              />
              <StatCard
                label="Patients"
                value={stats.patients}
                meta="Self-tracking portals"
                icon={User}
                tone="mint"
              />
              <StatCard
                label="Doctors"
                value={stats.doctors}
                meta="Clinical telemedicine providers"
                icon={Stethoscope}
                tone="teal"
              />
              <StatCard
                label="Administrators"
                value={stats.admins}
                meta="System provisioning access"
                icon={ShieldCheck}
                tone="warning"
              />
            </div>

            <Card>
              <CardHeader
                title="Provisioned Accounts"
                description="Filter by account role or search by name, email, hospital, or clinician ID."
                action={
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: `All (${stats.total})` },
                      { id: 'patient', label: `Patients (${stats.patients})` },
                      { id: 'doctor', label: `Doctors (${stats.doctors})` },
                      { id: 'admin', label: `Admins (${stats.admins})` },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRoleFilter(opt.id)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          roleFilter === opt.id
                            ? 'bg-primary-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                }
              />

              <div className="mb-4 max-w-md">
                <Input
                  aria-label="Search accounts"
                  icon={Search}
                  placeholder="Search name, email, specialization, or DOC ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {users.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No matching accounts"
                  description={
                    searchTerm.trim() || roleFilter !== 'all'
                      ? 'Adjust your role filter or search query.'
                      : 'Create your first Patient or Doctor account to get started.'
                  }
                  actionLabel={roleFilter === 'doctor' ? 'Create Doctor' : 'Create Patient'}
                  onAction={() => openCreateModal(roleFilter === 'doctor' ? 'doctor' : 'patient')}
                />
              ) : (
                <>
                  <div className="hidden md:block">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeader>User</TableHeader>
                          <TableHeader>Role</TableHeader>
                          <TableHeader>Clinical / Profile Info</TableHeader>
                          <TableHeader>Created</TableHeader>
                          <TableHeader className="text-right">Actions</TableHeader>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {users.map((u) => {
                          const roleCfg = ROLE_BADGE[u.role] || {
                            variant: 'neutral',
                            label: u.role,
                          };
                          const isSelf = currentAdmin?.id === u.id;
                          return (
                            <TableRow key={u.id}>
                              <TableCell>
                                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                                  <span>{u.name}</span>
                                  {u.isDemo && <Badge variant="neutral">Demo</Badge>}
                                </div>
                                <div className="text-xs text-slate-500">{u.email}</div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={roleCfg.variant} dot>
                                  {roleCfg.label}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-xs text-slate-600">
                                {u.role === 'doctor' ? (
                                  <div>
                                    <span className="font-medium text-slate-800">
                                      {u.specialization || 'General Medicine'}
                                    </span>
                                    {u.hospitalName ? ` · ${u.hospitalName}` : ''}
                                    {u.doctorUniqueId && (
                                      <span className="ml-2 font-mono text-[11px] text-primary-700">
                                        {u.doctorUniqueId}
                                      </span>
                                    )}
                                  </div>
                                ) : u.role === 'patient' ? (
                                  <div>
                                    <span className="font-medium text-slate-800">
                                      {u.diabetesType || 'Type 2'}
                                    </span>
                                    {' · '}
                                    <span className="tabular-nums">
                                      Target {u.targetMin ?? 70}–{u.targetMax ?? 180} mg/dL
                                    </span>
                                  </div>
                                ) : (
                                  <span>System Administrator</span>
                                )}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-xs text-slate-500">
                                {u.createdAt ? formatDate(u.createdAt) : '—'}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(u)}
                                    aria-label={`Edit account ${u.name}`}
                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSelf}
                                    onClick={() => setDeleteTarget(u)}
                                    aria-label={`Delete account ${u.name}`}
                                    title={
                                      isSelf
                                        ? 'You cannot delete your active session account'
                                        : 'Delete account'
                                    }
                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-35 transition-colors"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="space-y-3 md:hidden">
                    {users.map((u) => {
                      const roleCfg = ROLE_BADGE[u.role] || {
                        variant: 'neutral',
                        label: u.role,
                      };
                      const isSelf = currentAdmin?.id === u.id;
                      return (
                        <div
                          key={u.id}
                          className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="truncate text-sm font-semibold text-slate-900">
                                  {u.name}
                                </p>
                                {u.isDemo && <Badge variant="neutral">Demo</Badge>}
                              </div>
                              <p className="truncate text-xs text-slate-500">{u.email}</p>
                            </div>
                            <Badge variant={roleCfg.variant} dot>
                              {roleCfg.label}
                            </Badge>
                          </div>

                          <p className="text-xs text-slate-600">
                            {u.role === 'doctor'
                              ? `${u.specialization || 'General Medicine'}${u.hospitalName ? ` · ${u.hospitalName}` : ''}${u.doctorUniqueId ? ` (${u.doctorUniqueId})` : ''}`
                              : u.role === 'patient'
                              ? `${u.diabetesType || 'Type 2'} · Target ${u.targetMin ?? 70}–${u.targetMax ?? 180} mg/dL`
                              : 'System Administrator'}
                          </p>

                          <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                            <span className="text-[11px] text-slate-400">
                              Created {u.createdAt ? formatDate(u.createdAt) : '—'}
                            </span>
                            <div className="flex items-center gap-2">
                              <Button
                                size="xs"
                                variant="secondary"
                                icon={Edit3}
                                onClick={() => openEditModal(u)}
                              >
                                Edit
                              </Button>
                              {!isSelf && (
                                <Button
                                  size="xs"
                                  variant="danger-subtle"
                                  icon={Trash2}
                                  onClick={() => setDeleteTarget(u)}
                                >
                                  Delete
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </Card>
          </>
        )}
      </div>

      <AdminUserModal
        open={modalOpen}
        editingUser={editingUser}
        initialRole={initialRole}
        onClose={() => {
          setModalOpen(false);
          setEditingUser(null);
        }}
        onSaved={() => {
          setModalOpen(false);
          setEditingUser(null);
          loadUsers();
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete User Account"
        message={
          deleteTarget
            ? `Permanently delete ${deleteTarget.name} (${deleteTarget.email}) and all associated tracking records?`
            : ''
        }
        confirmLabel="Delete Account"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
