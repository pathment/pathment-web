'use client';

import { useState } from 'react';
import { AdminScopeFilter } from '@/components/admin/AdminScopeFilter';
import Link from 'next/link';
import {
  GraduationCap,
  UserCheck,
  TrendingDown,
  ExternalLink,
  Loader2,
  Trash2,
  ShieldOff,
  ShieldCheck,
  Pencil,
  MoreVertical,
} from 'lucide-react';
import { EditUserDrawer } from '@/components/admin/EditUserDrawer';
import { DataTable, DataTableColumn } from '@/components/shared/DataTable';
import { TablePagination } from '@/components/shared/TablePagination';
import {
  StatsCard,
  PageHeader,
  SearchAndFilterBar,
} from '@/components/admin/ui';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { formatDate } from '@/lib/utils/datetime';
import { Person } from '@/components/shared/Person';
import { useMentorsList, MentorListItem, AcceptingFilter } from '@/lib/hooks/admin/useMentorsList';
import { mentorApi } from '@/lib/services/mentor-api';
import { extractApiErrorMessage } from '@/lib/utils/api-error';
import { toast } from 'sonner';
import { useConfirm } from '@/lib/context/ConfirmContext';

// ─── Column definitions ───────────────────────────────────────────────────────

/** "Today" / "Yesterday" / "5d ago" / "3 mo ago" / "Never". */
function relativeTime(dateStr?: string | null): string {
  if (!dateStr) return 'Never';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Never';
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)} mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

const columns: DataTableColumn<MentorListItem>[] = [
  {
    key: 'firstName',
    label: 'Mentor',
    render: (_, row) => (
      <div className="flex items-center gap-2">
        <Person person={row} href={`/admin/mentors/${row.id}`} size="md" />
        {row.status === 'suspended' && (
          <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[11px] font-medium dark:bg-amber-500/10 dark:text-amber-300">Suspended</span>
        )}
      </div>
    ),
  },
  {
    key: 'mentorProfile' as keyof MentorListItem,
    label: 'Expertise',
    render: (_, row) => {
      const about = [row.mentorProfile?.title, row.mentorProfile?.organization].filter(Boolean).join(' · ');
      const specs = row.specializations ?? [];
      if (!about && !specs.length) return <span className="text-sm text-slate-400">—</span>;
      return (
        <div className="min-w-0 max-w-[200px]">
          {about && <p className="truncate text-sm text-slate-900" title={about}>{about}</p>}
          {specs.length > 0 && (
            <p className="truncate text-xs text-slate-500" title={specs.join(', ')}>
              {specs.slice(0, 2).join(', ')}{specs.length > 2 ? ` +${specs.length - 2}` : ''}
            </p>
          )}
        </div>
      );
    },
  },
  {
    key: 'capacity' as keyof MentorListItem,
    label: 'Mentees',
    render: (_, row) => {
      // Counted from the clans they run, like the mentor's own page.
      const current = row.activeMentees ?? 0;
      const max = row.mentorProfile?.maxMentees ?? 0;
      const pct = max > 0 ? Math.round((current / max) * 100) : 0;
      return (
        <div className="min-w-[110px]">
          <div className="flex justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-medium text-slate-700">{current}/{max}</span>
            <span>{pct}%</span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                pct < 70 ? 'bg-green-500' : pct < 90 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
        </div>
      );
    },
  },
  {
    key: 'clans' as keyof MentorListItem,
    label: 'Clans',
    render: (_, row) => {
      const clans = row.clans ?? [];
      if (clans.length === 0) return <span className="text-slate-400 text-sm">—</span>;
      const visible = clans.slice(0, 2);
      const remaining = clans.length - visible.length;
      return (
        <div className="flex flex-col gap-1">
          {visible.map((c) => (
            <span key={c.id} className="inline-flex items-center gap-1 text-xs text-slate-700">
              <span className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${c.role === 'lead_mentor' ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-600'}`}>
                {c.role === 'lead_mentor' ? 'Lead' : 'Co'}
              </span>
              <span className="truncate max-w-[120px]">{c.name}</span>
            </span>
          ))}
          {remaining > 0 && <span className="text-xs text-slate-400">+{remaining} more</span>}
        </div>
      );
    },
  },
  {
    key: 'accepting' as keyof MentorListItem,
    label: 'Status',
    render: (_, row) => {
      const accepting = row.mentorProfile?.isAcceptingMentees !== false;
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            accepting ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${accepting ? 'bg-green-500' : 'bg-slate-400'}`}
          />
          {accepting ? 'Accepting' : 'Closed'}
        </span>
      );
    },
  },
  {
    key: 'lastLoginAt' as keyof MentorListItem,
    label: 'Last active',
    render: (_, row) => <span className="text-sm text-slate-600">{relativeTime(row.lastLoginAt)}</span>,
  },
  {
    key: 'createdAt',
    label: 'Joined',
    sortable: true,
    render: (val) =>
      val ? (
        <span className="text-sm text-slate-600">
          {formatDate(val)}
        </span>
      ) : (
        <span className="text-slate-400">-</span>
      ),
  },
];

const ACCEPTING_OPTIONS = [
  { value: 'all', label: 'All Mentors' },
  { value: 'accepting', label: 'Accepting Mentees' },
  { value: 'not_accepting', label: 'Not Accepting' },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminMentorsListPage() {
  const {
    mentors,
    isLoading,
    error,
    pagination,
    search,
    setSearch,
    acceptingFilter,
    setAcceptingFilter,
    refetch,
  } = useMentorsList();

  const confirm = useConfirm();
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [suspendLoading, setSuspendLoading] = useState<string | null>(null);
  const [editUser, setEditUser] = useState<MentorListItem | null>(null);

  const handleDelete = async (id: string, name: string) => {
    if (!(await confirm({ title: `Remove ${name} from this workspace?`, description: `This removes their workspace access. Their account, records, and access to other workspaces are preserved.`, variant: 'danger', confirmLabel: 'Remove' }))) return;
    try {
      setDeleteLoading(id);
      await mentorApi.deleteUser(id);
      toast.success(`${name} has been removed from this workspace.`);
      refetch();
    } catch (err: unknown) {
      toast.error(extractApiErrorMessage(err, 'Could not remove workspace member'));
    } finally {
      setDeleteLoading(null);
    }
  };

  const toggleSuspended = async (row: MentorListItem) => {
    const isSuspended = row.status === 'suspended';
    const name = `${row.firstName} ${row.lastName}`;
    if (!(await confirm(isSuspended
      ? { title: `Let ${name} back in?`, description: 'They get their access to this workspace back.', confirmLabel: 'Let back in' }
      : { title: `Suspend ${name}?`, description: 'They lose access to this workspace until you let them back in. Their other workspaces are not affected.', confirmLabel: 'Suspend', variant: 'danger' }))) return;
    try {
      setSuspendLoading(row.id);
      if (isSuspended) {
        await mentorApi.unsuspendUser(row.id);
        toast.success(`${name} has been reactivated in this workspace.`);
      } else {
        await mentorApi.suspendUser(row.id);
        toast.success(`${name} has been suspended in this workspace.`);
      }
      refetch();
    } catch (err: unknown) {
      toast.error(extractApiErrorMessage(err, `Could not ${isSuspended ? 'unsuspend' : 'suspend'} user`));
    } finally {
      setSuspendLoading(null);
    }
  };

  // Stats derived from current page
  const acceptingCount = mentors.filter(
    (m) => m.mentorProfile?.isAcceptingMentees !== false
  ).length;

  const atCapacityCount = mentors.filter((m) => {
    const max = m.mentorProfile?.maxMentees;
    return !!max && (m.activeMentees ?? 0) >= max;
  }).length;

  const actionColumn: DataTableColumn<MentorListItem> = {
    key: 'actions' as keyof MentorListItem,
    label: '',
    align: 'right',
    render: (_, row) => {
      const isSuspended = row.status === 'suspended';
      const name = `${row.firstName} ${row.lastName}`;
      return (
        <div className="flex items-center justify-end gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`Actions for ${name}`}
              disabled={suspendLoading === row.id || deleteLoading === row.id}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
            >
              {suspendLoading === row.id || deleteLoading === row.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreVertical className="h-4 w-4" />}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem asChild><Link href={`/admin/mentors/${row.id}`}><ExternalLink />Open profile</Link></DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setEditUser(row)}><Pencil />Account details</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toggleSuspended(row)}>
                {isSuspended ? <ShieldCheck /> : <ShieldOff />}{isSuspended ? 'Let back in' : 'Suspend'}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => handleDelete(row.id, name)}><Trash2 />Remove from workspace</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    },
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mentors"
        subtitle="Everyone mentoring in this workspace."
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatsCard
          icon={GraduationCap}
          label="Mentors"
          value={isLoading ? '-' : pagination.total}
          colorClass="text-purple-600 bg-purple-50"
        />
        <StatsCard
          icon={UserCheck}
          label="Accepting mentees"
          value={isLoading ? '-' : acceptingCount}
          colorClass="text-green-600 bg-green-50"
          sub="on this page"
        />
        <StatsCard
          icon={TrendingDown}
          label="At full capacity"
          value={isLoading ? '-' : atCapacityCount}
          colorClass="text-amber-600 bg-amber-50"
          sub="on this page"
        />
      </div>

      {/* Search + Filter */}
      {/* Which programme, and which clan inside it. Shared across the
          People screens, so the choice is made once. */}
      <AdminScopeFilter showClan className="mb-3" />

      <SearchAndFilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search by name or email…"
        filters={[
          {
            value: acceptingFilter,
            onChange: (v) => setAcceptingFilter(v as AcceptingFilter),
            options: ACCEPTING_OPTIONS,
          },
        ]}
      />

      {/* Table */}
      <DataTable<MentorListItem>
        columns={[...columns, actionColumn]}
        data={mentors}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyState={{
          title: 'No mentors found',
          description: search
            ? 'No mentors match your search. Try a different name or email.'
            : acceptingFilter !== 'all'
              ? 'No mentors match this filter.'
              : 'No mentors are registered on the platform yet.',
        }}
      />

      <TablePagination pagination={pagination} isLoading={isLoading} />

      {editUser && (
        <EditUserDrawer
          user={{ id: editUser.id, firstName: editUser.firstName, lastName: editUser.lastName, email: editUser.email, role: 'mentor' }}
          onClose={() => setEditUser(null)}
          onSaved={refetch}
        />
      )}
    </div>
  );
}
