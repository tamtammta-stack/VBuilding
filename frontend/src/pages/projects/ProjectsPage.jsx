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
import ProjectDialog from './ProjectDialog';
import ProjectTable from './ProjectTable';
import { useProjects } from './useProjects';

/** The projects of the workspace: the level above the buildings, each counting what it holds. */
export default function ProjectsPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const notice = useNotice();
  const confirm = useConfirm();

  const projects = useProjects({ notice, confirm });
  const [editor, setEditor] = useState(null);

  async function handleSave(draft) {
    if (await projects.save(editor.project, draft)) setEditor(null);
  }

  const addAction = can(P.projects.create) && (
    <Button
      variant="contained"
      startIcon={<AddIcon />}
      onClick={() => setEditor({ project: null })}
    >
      {t('projects.add')}
    </Button>
  );

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('projects.title')}
        subtitle={t('projects.subtitle')}
        actions={addAction}
      />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <ProjectTable
        projects={projects.items}
        loading={projects.loading}
        onEdit={can(P.projects.edit) ? (project) => setEditor({ project }) : undefined}
        onDelete={can(P.projects.delete) ? projects.remove : undefined}
      />

      <ProjectDialog
        open={Boolean(editor)}
        project={editor?.project}
        onClose={() => setEditor(null)}
        onSubmit={handleSave}
      />

      <ConfirmDialog {...confirm.dialogProps} />
    </Stack>
  );
}
