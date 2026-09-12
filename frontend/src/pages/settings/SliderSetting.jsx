import { Box, Slider, Typography } from '@mui/material';

/**
 * A numeric appearance setting. Both settings that use it are measured in pixels, so the unit is
 * part of the control rather than yet another prop.
 *
 * The value is committed on release, not while dragging: every change rebuilds the whole MUI
 * theme, which is far too heavy to run on each pixel of a drag.
 */
export default function SliderSetting({ label, value, min, max, step, onChange }) {
  return (
    <Box>
      <Typography variant="subtitle2">
        {label}: {value}px
      </Typography>
      <Slider
        min={min}
        max={max}
        step={step}
        marks
        value={value}
        onChangeCommitted={(_, next) => onChange(next)}
      />
    </Box>
  );
}
