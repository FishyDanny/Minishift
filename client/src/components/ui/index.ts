// Barrel export for the shared UI component library.
// Each primitive is exported both as a named component and (where relevant)
// with its option/prop interfaces and string-union types.

export { default as Icon } from './Icon';
export type { IconProps } from './Icon';
export { ICON_PATHS, type IconName } from './icons';

export { default as Kbd } from './Kbd';

export { default as Badge } from './Badge';
export type { BadgeTone } from './Badge';

export { default as StatusDot } from './StatusDot';
export type { StatusTone } from './StatusDot';

export { default as ShiftChip } from './ShiftChip';
export type { ShiftState } from './ShiftChip';

export { default as Callout } from './Callout';
export type { CalloutTone } from './Callout';

export { default as ComplianceFlag } from './ComplianceFlag';

export { default as Toggle } from './Toggle';

export { default as Avatar } from './Avatar';

export { default as EmptyState } from './EmptyState';

export { default as LoadingState } from './LoadingState';

export { default as ErrorAlert } from './ErrorAlert';

export { default as Field } from './Field';

export { default as Tabs } from './Tabs';
export type { TabItem } from './Tabs';

export { default as TabPanel } from './TabPanel';

export { default as PageHead } from './PageHead';

export { default as SectionCard } from './SectionCard';

export { default as KpiTile } from './KpiTile';

export { default as DataTable } from './DataTable';
export type { Column } from './DataTable';

export { default as Modal } from './Modal';

export { default as NavList } from './NavList';
export type { NavItemData } from './NavList';

export { default as Progress } from './Progress';

export { default as Timeline } from './Timeline';
export type { TimelineEvent } from './Timeline';

export { default as CoverageHeatmap } from './CoverageHeatmap';
export type {
  CoverageLevel,
  CoverageRow,
  CoverageHeatmapProps,
} from './CoverageHeatmap';

export { default as ShotGrid } from './ShotGrid';
export type { ShotTile } from './ShotGrid';

export { default as Kanban } from './Kanban';
export type { KanbanCard, KanbanColumn } from './Kanban';
