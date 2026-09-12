import AddIcon from '@mui/icons-material/Add';
import { Button, Paper, Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { P } from '../../api/permissions';
import ConfirmDialog from '../../components/ConfirmDialog';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import SearchField from '../../components/SearchField';
import { useAuth } from '../../context/AuthContext';
import { useConfirm, useNotice } from '../../hooks';
import IssueGroupDialog from './IssueGroupDialog';
import IssueGroupTable from './IssueGroupTable';
import { useIssueGroups } from './useIssueGroups';

/** Nhóm vấn đề: how cases are classified and how fast each class must be answered. */
export default function IssueGroupsPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const notice = useNotice();
  const confirm = useConfirm();

  const groups = useIssueGroups({ notice, confirm });
  const [editor, setEditor] = useState(null);

  async function handleSave(draft) {
    if (await groups.save(editor.group, draft)) setEditor(null);
  }

  const addAction = can(P.issueGroups.create) && (
    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditor({ group: null })}>
      {t('issueGroups.add')}
    </Button>
  );

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('issueGroups.title')}
        subtitle={t('issueGroups.subtitle')}
        actions={addAction}
      />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <Paper sx={{ p: 2 }}>
        <SearchField
          value={groups.keyword}
          onChange={groups.setKeyword}
          onSubmit={groups.submitSearch}
          placeholder={t('issueGroups.searchPlaceholder')}
        />
      </Paper>

      <IssueGroupTable
        groups={groups.items}
        loading={groups.loading}
        pagination={groups.pagination}
        onEdit={can(P.issueGroups.edit) ? (group) => setEditor({ group }) : undefined}
        onDelete={can(P.issueGroups.delete) ? groups.remove : undefined}
      />

      <IssueGroupDialog
        open={Boolean(editor)}
        group={editor?.group}
        onClose={() => setEditor(null)}
        onSubmit={handleSave}
      />

      <ConfirmDialog {...confirm.dialogProps} />
    </Stack>
  );
}
