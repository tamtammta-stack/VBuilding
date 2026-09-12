import { Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usersApi } from '../../api';
import { P } from '../../api/permissions';
import ConfirmDialog from '../../components/ConfirmDialog';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useConfirm, useLookup, useNotice } from '../../hooks';
import AssignCaseDialog from './AssignCaseDialog';
import CaseBoardFilters from './CaseBoardFilters';
import CaseBoardSummaryCards from './CaseBoardSummaryCards';
import CaseBoardTable from './CaseBoardTable';
import CaseDetailDialog from './CaseDetailDialog';
import { permittedCaseActions } from './caseRules';
import { useCaseBoard } from './useCaseBoard';

/** Enough to fill the assignee dropdowns; the screen has no picker for larger staff lists. */
const ASSIGNEE_LIMIT = 100;

const EMPTY_FILTERS = {
  caseType: '',
  status: '',
  priority: '',
  department: '',
  assigneeUserId: '',
  onlyOverdue: false,
  onlyMine: false,
};

/** Mockup 17.4 — danh sách điều phối: every open case of one building, worst first. */
export default function CaseBoardPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const notice = useNotice();
  const confirm = useConfirm();

  const [buildingId, setBuildingId] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [assignTarget, setAssignTarget] = useState(null);

  const board = useCaseBoard({ buildingId, filters, notice, confirm });

  // The staff list comes from ABP's Identity module, which needs its own permission on top.
  const { options: assignees } = useLookup(
    () => usersApi.list({ MaxResultCount: ASSIGNEE_LIMIT }).then((page) => page.items ?? []),
    [],
    can(P.cases.assign) && can(P.users.view),
  );

  const permitted = permittedCaseActions(board.actions, can);

  // Assigning needs a person and a department, so the button opens a dialog instead of firing.
  const actions = { ...permitted, onAssign: permitted.onAssign && setAssignTarget };

  const handleFilterChange = (field, value) =>
    setFilters((previous) => ({ ...previous, [field]: value }));

  async function handleAssign(payload) {
    if (await permitted.onAssign(assignTarget, payload)) setAssignTarget(null);
  }

  return (
    <Stack spacing={2}>
      <PageHeader title={t('cases.boardTitle')} subtitle={t('cases.boardSubtitle')} />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <CaseBoardSummaryCards counters={board.counters} />

      <CaseBoardFilters
        buildingId={buildingId}
        onBuildingChange={setBuildingId}
        filters={filters}
        onFilterChange={handleFilterChange}
        search={{
          keyword: board.keyword,
          onChange: board.setKeyword,
          onSubmit: board.submitSearch,
        }}
        assignees={assignees}
      />

      <CaseBoardTable
        cases={board.items}
        loading={board.loading}
        pagination={board.pagination}
        onOpenDetail={board.openDetail}
        onAssign={actions.onAssign}
        onEscalate={actions.onEscalate}
      />

      <CaseDetailDialog
        subject={board.subject}
        open={Boolean(board.subject)}
        onClose={board.closeDetail}
        actions={actions}
        related={{ nextStatuses: board.nextStatuses, history: board.relatedHistory }}
      />

      <AssignCaseDialog
        open={Boolean(assignTarget)}
        subject={assignTarget}
        users={assignees}
        onClose={() => setAssignTarget(null)}
        onSubmit={handleAssign}
      />

      <ConfirmDialog {...confirm.dialogProps} />
    </Stack>
  );
}
