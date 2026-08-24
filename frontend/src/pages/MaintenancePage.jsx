import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import ListAltIcon from '@mui/icons-material/ListAlt';
import ScheduleIcon from '@mui/icons-material/Schedule';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorMessage } from '../api/client';
import BuildingFilter from '../components/BuildingFilter';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import StatusChip from '../components/StatusChip';
import {
  MaintenanceCategoryValues,
  MaintenancePriorityColor,
  MaintenancePriorityValues,
  MaintenanceStatusColor,
  MaintenanceStatusValues,
  enumOptions,
  formatDateTime,
} from '../api/enums';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  apartmentId: '',
  title: '',
  description: '',
  category: 9,
  priority: 1,
};

export default function MaintenancePage() {
  const { t } = useTranslation();
  const { can } = useAuth();

  const [buildingId, setBuildingId] = useState(null);
  const [filters, setFilters] = useState({ status: '', priority: '' });
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');

  const [groups, setGroups] = useState([]);
  const [summary, setSummary] = useState(null);
  const [apartments, setApartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [expanded, setExpanded] = useState([]);
  const [error, setError] = useState('');

  const [form, setForm] = useState(null);
  const [detail, setDetail] = useState(null);
  const [assignDialog, setAssignDialog] = useState(null);
  const [comment, setComment] = useState('');

  const categoryOptions = enumOptions(t, 'maintenanceCategory', MaintenanceCategoryValues);
  const priorityOptions = enumOptions(t, 'maintenancePriority', MaintenancePriorityValues);
  const statusOptions = enumOptions(t, 'maintenanceStatus', MaintenanceStatusValues);

  const load = useCallback(async () => {
    if (!buildingId) return;
    setError('');
    try {
      const params = {
        BuildingId: buildingId,
        Status: filters.status !== '' ? filters.status : undefined,
        Priority: filters.priority !== '' ? filters.priority : undefined,
        Filter: search || undefined,
        MaxResultCount: 1000,
      };

      const [grouped, stats] = await Promise.all([
        api.get('/api/app/maintenance/grouped-by-floor', { params }),
        api.get('/api/app/maintenance/summary', { params: { BuildingId: buildingId } }),
      ]);

      const items = grouped.data.items ?? [];
      setGroups(items);
      setSummary(stats.data);
      // Open the first two floors so the board is readable without extra clicks.
      setExpanded(items.slice(0, 2).map((group) => group.floorName));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [buildingId, filters, search]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!buildingId) return;
    api
      .get(`/api/app/apartment/lookup/${buildingId}`)
      .then(({ data }) => setApartments(data.items ?? []))
      .catch(() => setApartments([]));
  }, [buildingId]);

  useEffect(() => {
    if (!can(P.maintenance.assign)) return;
    api
      .get('/api/identity/users', { params: { MaxResultCount: 100 } })
      .then(({ data }) => setUsers(data.items ?? []))
      .catch(() => setUsers([]));
  }, [can]);

  async function openDetail(request) {
    try {
      const { data } = await api.get(`/api/app/maintenance/${request.id}`);
      setDetail(data);
      setComment('');
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function save() {
    try {
      const payload = { ...form, buildingId, apartmentId: form.apartmentId || null };
      if (form.id) await api.put(`/api/app/maintenance/${form.id}`, payload);
      else await api.post('/api/app/maintenance', payload);
      setForm(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function assign() {
    try {
      const { data } = await api.post(`/api/app/maintenance/${assignDialog.request.id}/assign`, {
        userId: assignDialog.userId,
      });
      setAssignDialog(null);
      setDetail(data);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function changeStatus(request, status) {
    try {
      const { data } = await api.post(`/api/app/maintenance/${request.id}/change-status`, { status });
      setDetail(data);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function addComment() {
    if (!comment.trim()) return;
    try {
      const { data } = await api.post(`/api/app/maintenance/${detail.id}/comment`, {
        content: comment.trim(),
      });
      setDetail(data);
      setComment('');
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function remove(request) {
    if (!window.confirm(t('maintenance.confirmDelete', { code: request.code }))) return;
    try {
      await api.delete(`/api/app/maintenance/${request.id}`);
      setDetail(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function toggleExpanded(name) {
    setExpanded((prev) => (prev.includes(name) ? prev.filter((g) => g !== name) : [...prev, name]));
  }

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('maintenance.title')}
        subtitle={t('maintenance.subtitle')}
        actions={
          can(P.maintenance.create) && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              disabled={!buildingId}
              onClick={() => setForm({ ...emptyForm })}
            >
              {t('maintenance.create')}
            </Button>
          )
        }
      />

      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard icon={<ListAltIcon />} color="primary" label={t('maintenance.total')} value={summary?.totalCount ?? 0} />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<HourglassEmptyIcon />}
            color="warning"
            label={t('maintenance.inProgress')}
            value={summary?.inProgressCount ?? 0}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<CheckCircleIcon />}
            color="success"
            label={t('maintenance.completed')}
            value={summary?.completedCount ?? 0}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<ScheduleIcon />}
            color="error"
            label={t('maintenance.overdueCount')}
            value={summary?.overdueCount ?? 0}
          />
        </Grid>
      </Grid>

      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <BuildingFilter value={buildingId} onChange={setBuildingId} />

          <TextField
            select
            size="small"
            label={t('common.status')}
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            {statusOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label={t('maintenance.priority')}
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            {priorityOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            label={t('common.search')}
            placeholder={t('maintenance.searchPlaceholder')}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setSearch(keyword)}
            sx={{ minWidth: 260 }}
          />
        </Stack>
      </Paper>

      <Typography variant="subtitle1" fontWeight={700}>
        {t('maintenance.byFloor')}
      </Typography>

      {groups.length === 0 && (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">{t('common.noData')}</Typography>
        </Paper>
      )}

      {groups.map((group) => (
        <Accordion
          key={group.floorName}
          expanded={expanded.includes(group.floorName)}
          onChange={() => toggleExpanded(group.floorName)}
          disableGutters
          elevation={0}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: '100%', pr: 1 }}>
              <Typography fontWeight={700}>{group.floorName}</Typography>
              <Chip size="small" label={group.requests.length} />
              <Box sx={{ flexGrow: 1 }} />
              {group.highCount > 0 && (
                <StatusChip size="small" color="error" label={group.highCount} />
              )}
              {group.normalCount > 0 && (
                <StatusChip size="small" color="warning" label={group.normalCount} />
              )}
              {group.lowCount > 0 && <Chip size="small" label={group.lowCount} />}
            </Stack>
          </AccordionSummary>

          <AccordionDetails sx={{ p: 0 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('maintenance.code')}</TableCell>
                  <TableCell>{t('fees.apartment')}</TableCell>
                  <TableCell>{t('maintenance.requestTitle')}</TableCell>
                  <TableCell>{t('maintenance.priority')}</TableCell>
                  <TableCell>{t('common.status')}</TableCell>
                  <TableCell>{t('maintenance.assignee')}</TableCell>
                  <TableCell>{t('maintenance.dueDate')}</TableCell>
                  <TableCell align="right">{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {group.requests.map((request) => (
                  <TableRow key={request.id} hover>
                    <TableCell>{request.code}</TableCell>
                    <TableCell>{request.apartmentCode ?? t('common.notAvailable')}</TableCell>
                    <TableCell>{request.title}</TableCell>
                    <TableCell>
                      <StatusChip
                        label={t(`enums.maintenancePriority.${request.priority}`)}
                        color={MaintenancePriorityColor[request.priority]}
                      />
                    </TableCell>
                    <TableCell>
                      <StatusChip
                        label={t(`enums.maintenanceStatus.${request.status}`)}
                        color={MaintenanceStatusColor[request.status]}
                      />
                    </TableCell>
                    <TableCell>
                      {request.assignedToUserName ?? (
                        <Typography variant="caption" color="text.secondary">
                          {t('maintenance.unassigned')}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color={request.isOverdue ? 'error.main' : 'inherit'}>
                        {formatDateTime(request.dueDate)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title={t('common.details')}>
                        <IconButton size="small" onClick={() => openDetail(request)}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {can(P.maintenance.assign) && (
                        <Tooltip title={t('maintenance.assign')}>
                          <IconButton
                            size="small"
                            onClick={() =>
                              setAssignDialog({ request, userId: request.assignedToUserId ?? '' })
                            }
                          >
                            <AssignmentIndIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {can(P.maintenance.edit) && (
                        <Tooltip title={t('common.edit')}>
                          <IconButton
                            size="small"
                            onClick={() =>
                              setForm({
                                id: request.id,
                                apartmentId: request.apartmentId ?? '',
                                title: request.title,
                                description: request.description ?? '',
                                category: request.category,
                                priority: request.priority,
                              })
                            }
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {can(P.maintenance.delete) && (
                        <Tooltip title={t('common.delete')}>
                          <IconButton size="small" color="error" onClick={() => remove(request)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AccordionDetails>
        </Accordion>
      ))}

      {/* Create / edit request */}
      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{form?.id ? t('maintenance.edit') : t('maintenance.create')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label={t('maintenance.requestTitle')}
              value={form?.title ?? ''}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <TextField
              select
              label={t('fees.apartment')}
              value={form?.apartmentId ?? ''}
              onChange={(e) => setForm({ ...form, apartmentId: e.target.value })}
            >
              <MenuItem value="">{t('common.none')}</MenuItem>
              {apartments.map((apartment) => (
                <MenuItem key={apartment.id} value={apartment.id}>
                  {apartment.code} — {apartment.floorName}
                </MenuItem>
              ))}
            </TextField>

            <Stack direction="row" spacing={2}>
              <TextField
                select
                fullWidth
                label={t('maintenance.category')}
                value={form?.category ?? 9}
                onChange={(e) => setForm({ ...form, category: Number(e.target.value) })}
              >
                {categoryOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                fullWidth
                label={t('maintenance.priority')}
                value={form?.priority ?? 1}
                onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                helperText={t('maintenance.slaHint', {
                  hours: { 0: 168, 1: 72, 2: 24, 3: 4 }[form?.priority ?? 1],
                })}
              >
                {priorityOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <TextField
              label={t('residents.note')}
              multiline
              rows={3}
              value={form?.description ?? ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={save}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Request detail */}
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="md">
        <DialogTitle>{t('maintenance.detailTitle', { code: detail?.code })}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="h6" gutterBottom>
            {detail?.title}
          </Typography>

          <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
            <StatusChip
              label={t(`enums.maintenancePriority.${detail?.priority ?? 1}`)}
              color={MaintenancePriorityColor[detail?.priority ?? 1]}
            />
            <StatusChip
              label={t(`enums.maintenanceStatus.${detail?.status ?? 0}`)}
              color={MaintenanceStatusColor[detail?.status ?? 0]}
            />
            <Chip size="small" label={t(`enums.maintenanceCategory.${detail?.category ?? 9}`)} />
            {detail?.isOverdue && <StatusChip color="error" label={t('maintenance.overdue')} />}
          </Stack>

          {detail?.description && (
            <Typography variant="body2" sx={{ mb: 2 }}>
              {detail.description}
            </Typography>
          )}

          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                {t('maintenance.createdAt')}
              </Typography>
              <Typography variant="body2">{formatDateTime(detail?.creationTime)}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                {t('maintenance.dueDate')}
              </Typography>
              <Typography variant="body2">{formatDateTime(detail?.dueDate)}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                {t('maintenance.assignee')}
              </Typography>
              <Typography variant="body2">
                {detail?.assignedToUserName ?? t('maintenance.unassigned')}
              </Typography>
            </Box>
          </Stack>

          {can(P.maintenance.process) && (
            <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
              {statusOptions.map((option) => (
                <Button
                  key={option.value}
                  size="small"
                  variant={detail?.status === option.value ? 'contained' : 'outlined'}
                  onClick={() => changeStatus(detail, option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </Stack>
          )}

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle2" gutterBottom>
            {t('maintenance.comments')}
          </Typography>

          {detail?.comments?.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              {t('maintenance.noComments')}
            </Typography>
          )}

          <Stack spacing={1.5} sx={{ mb: 2 }}>
            {detail?.comments?.map((item) => (
              <Stack key={item.id} direction="row" spacing={1.5}>
                <Avatar sx={{ width: 30, height: 30, bgcolor: 'primary.main', fontSize: 14 }}>
                  {(item.authorUserName ?? '?')[0].toUpperCase()}
                </Avatar>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    {item.authorUserName} · {formatDateTime(item.creationTime)}
                  </Typography>
                  <Typography variant="body2">{item.content}</Typography>
                </Box>
              </Stack>
            ))}
          </Stack>

          <Stack direction="row" spacing={1}>
            <TextField
              fullWidth
              size="small"
              placeholder={t('maintenance.addComment')}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addComment()}
            />
            <Button variant="contained" onClick={addComment}>
              {t('maintenance.send')}
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetail(null)}>{t('common.close')}</Button>
        </DialogActions>
      </Dialog>

      {/* Assign */}
      <Dialog open={Boolean(assignDialog)} onClose={() => setAssignDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>{t('maintenance.assign')}</DialogTitle>
        <DialogContent>
          <TextField
            select
            fullWidth
            sx={{ mt: 1 }}
            label={t('maintenance.assignTo')}
            value={assignDialog?.userId ?? ''}
            onChange={(e) => setAssignDialog({ ...assignDialog, userId: e.target.value })}
          >
            {users.map((user) => (
              <MenuItem key={user.id} value={user.id}>
                {user.name || user.userName}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialog(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={assign} disabled={!assignDialog?.userId}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
