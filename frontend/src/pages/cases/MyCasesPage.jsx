import AddIcon from '@mui/icons-material/Add';
import { Button, Paper, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { P } from '../../api/permissions';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import SearchField from '../../components/SearchField';
import { useAuth } from '../../context/AuthContext';
import { useNotice } from '../../hooks';
import CaseTrackingDialog from './CaseTrackingDialog';
import MyCasesTable from './MyCasesTable';
import { useMyCases } from './useMyCases';

/** Mockup 17.2 — the cases the signed-in resident raised, and how each of them is going. */
export default function MyCasesPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const navigate = useNavigate();
  const notice = useNotice();

  const cases = useMyCases({ notice });

  const createAction = can(P.cases.create) && (
    <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/cases/new')}>
      {t('cases.newCase')}
    </Button>
  );

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('cases.myTitle')}
        subtitle={t('cases.mySubtitle')}
        actions={createAction}
      />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <Paper sx={{ p: 2 }}>
        <SearchField
          value={cases.keyword}
          onChange={cases.setKeyword}
          onSubmit={cases.submitSearch}
          placeholder={t('cases.searchPlaceholder')}
        />
      </Paper>

      <MyCasesTable
        cases={cases.items}
        loading={cases.loading}
        pagination={cases.pagination}
        onOpenDetail={cases.openDetail}
      />

      <CaseTrackingDialog
        subject={cases.subject}
        open={Boolean(cases.subject)}
        onClose={cases.closeDetail}
        onAddNote={can(P.cases.publicNote) ? cases.addPublicNote : undefined}
        onDownload={cases.download}
      />
    </Stack>
  );
}
