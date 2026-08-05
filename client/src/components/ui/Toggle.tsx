import { Switch, type SxProps, type Theme } from '@mui/material';

// `.toggle` — thin wrapper over the themed MuiSwitch (36x20, primary when on).
export default function Toggle({
  checked,
  onChange,
  disabled,
  sx,
}: {
  checked: boolean;
  onChange?: (next: boolean) => void;
  disabled?: boolean;
  sx?: SxProps<Theme>;
}) {
  return (
    <Switch
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange?.(e.target.checked)}
      sx={sx}
    />
  );
}
