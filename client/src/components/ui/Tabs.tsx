import MuiTabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Stack from '@mui/material/Stack';
import { colors } from '../../theme/colors';

export interface TabItem {
  label: string;
  count?: number;
}

// `.tabs/.tab(.count)` — underline tabs with optional mono count badge.
export default function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: TabItem[];
  value: number;
  onChange: (index: number) => void;
}) {
  return (
    <MuiTabs value={value} onChange={(_, v) => onChange(v)} sx={{ mb: 2 }}>
      {tabs.map((t, i) => (
        <Tab
          key={t.label}
          label={
            <Stack direction="row" spacing={1} alignItems="center">
              <span>{t.label}</span>
              {t.count != null && (
                <span
                  style={{
                    fontFamily: colors.fontMono,
                    fontSize: '10.5px',
                    background: i === value ? colors.surface3 : colors.surface2,
                    color: i === value ? colors.heading : colors.secondary,
                    borderRadius: 4,
                    padding: '1px 6px',
                  }}
                >
                  {t.count}
                </span>
              )}
            </Stack>
          }
        />
      ))}
    </MuiTabs>
  );
}
