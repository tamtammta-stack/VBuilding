import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { Alert, Button, Grid, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import AppearanceForm from './AppearanceForm';
import AppearancePreview from './AppearancePreview';
import { useAppearanceSettings } from './useAppearanceSettings';

/** Appearance settings: the theme is previewed while it is edited and stored per user. */
export default function SettingsPage() {
  const { t } = useTranslation();
  const { preferences, update, dirty, saving, notice, save, reset } = useAppearanceSettings();

  const actions = (
    <>
      <Button startIcon={<RestartAltIcon />} onClick={reset} disabled={saving}>
        {t('settings.reset')}
      </Button>
      <Button variant="contained" onClick={save} disabled={saving || !dirty}>
        {t('settings.save')}
      </Button>
    </>
  );

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
        actions={actions}
      />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      {/* The reminder would contradict the banner that has just reported the save. */}
      {dirty && !notice.notice && <Alert severity="info">{t('settings.unsaved')}</Alert>}

      <Grid container spacing={2}>
        <Grid item xs={12} md={7}>
          <AppearanceForm preferences={preferences} onChange={update} />
        </Grid>
        <Grid item xs={12} md={5}>
          <AppearancePreview />
        </Grid>
      </Grid>
    </Stack>
  );
}
