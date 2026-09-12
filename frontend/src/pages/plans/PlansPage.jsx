import AddIcon from '@mui/icons-material/Add';
import { Button, Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { P } from '../../api/permissions';
import ConfirmDialog from '../../components/ConfirmDialog';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useConfirm, useNotice } from '../../hooks';
import PlanDialog from './PlanDialog';
import PlanTable from './PlanTable';
import { usePlans } from './usePlans';

/** The SaaS plan catalogue: what free, pro and max each promise, and what they cost. */
export default function PlansPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const notice = useNotice();
  const confirm = useConfirm();

  const plans = usePlans({ notice, confirm });
  const [editor, setEditor] = useState(null);

  async function handleSave(draft) {
    if (await plans.save(editor.plan, draft)) setEditor(null);
  }

  const addAction = can(P.plans.create) && (
    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditor({ plan: null })}>
      {t('plans.add')}
    </Button>
  );

  return (
    <Stack spacing={2}>
      <PageHeader title={t('plans.title')} subtitle={t('plans.subtitle')} actions={addAction} />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <PlanTable
        plans={plans.items}
        loading={plans.loading}
        onEdit={can(P.plans.edit) ? (plan) => setEditor({ plan }) : undefined}
        onDelete={can(P.plans.delete) ? plans.remove : undefined}
      />

      <PlanDialog
        open={Boolean(editor)}
        plan={editor?.plan}
        onClose={() => setEditor(null)}
        onSubmit={handleSave}
      />

      <ConfirmDialog {...confirm.dialogProps} />
    </Stack>
  );
}
