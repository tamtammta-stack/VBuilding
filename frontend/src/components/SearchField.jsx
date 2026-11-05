import SearchIcon from '@mui/icons-material/Search';
import { InputAdornment, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';

/**
 * Search box that commits on Enter rather than on every keystroke, which is what the list hooks
 * expect: `value`/`onChange` drive the box, `onSubmit` fires the request.
 */
export default function SearchField({ value, onChange, onSubmit, placeholder, sx }) {
  const { t } = useTranslation();

  return (
    <TextField
      size="small"
      value={value}
      placeholder={placeholder ?? t('common.searchHint')}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onSubmit();
      }}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <SearchIcon fontSize="small" />
          </InputAdornment>
        ),
      }}
      sx={{ minWidth: 260, ...sx }}
    />
  );
}
