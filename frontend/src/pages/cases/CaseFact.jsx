import { Box, Typography } from '@mui/material';

/**
 * One caption-over-value pair. Both case dialogs lay their facts out in the same strip, so the
 * pair lives here rather than being redefined next to each of them.
 */
export default function CaseFact({ label, value }) {
  return (
    <Box sx={{ minWidth: 160 }}>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2">{value}</Typography>
    </Box>
  );
}
