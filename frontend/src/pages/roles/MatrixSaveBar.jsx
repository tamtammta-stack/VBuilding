import UndoIcon from '@mui/icons-material/Undo';
import { Box, Button, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

/**
 * Sticky footer that appears as soon as the matrix differs from the server. It names the roles
 * that changed, because a permission grid gives no other clue about what a save is about to do.
 */
export default function MatrixSaveBar({ changedRoles, saving, onDiscard, onSave }) {
  const { t } = useTranslation();

  return (
    <Paper
      elevation={8}
      sx={{
        position: 'sticky',
        bottom: 16,
        p: 1.5,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        border: 1,
        borderColor: 'divider',
      }}
    >
      <Box sx={{ flexGrow: 1 }}>
        <Typography variant="body2" fontWeight={600}>
          {t('roles.rolesChanged', { count: changedRoles.length })}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {changedRoles.join(', ')}
        </Typography>
      </Box>
      <Button startIcon={<UndoIcon />} onClick={onDiscard}>
        {t('roles.discard')}
      </Button>
      <Button variant="contained" disabled={saving} onClick={onSave}>
        {t('roles.savePermissions')}
      </Button>
    </Paper>
  );
}
