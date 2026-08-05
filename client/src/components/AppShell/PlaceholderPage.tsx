import { type ReactNode } from 'react';
import { Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import PageHead from '../ui/PageHead';
import SectionCard from '../ui/SectionCard';
import EmptyState from '../ui/EmptyState';
import { colors } from '../../theme/colors';
import type { IconName } from '../ui/icons';

// Temporary placeholder for app routes whose full implementation lands in a
// later task. Keeps the shell navigable and the router compiling without
// stubbing in dead <div>s. Replaced by the real page when its task runs.
export default function PlaceholderPage({
  title,
  subtitle,
  icon,
  note,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon: IconName;
  note: string;
  actions?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <>
      <PageHead title={title} subtitle={subtitle} actions={actions} />
      <SectionCard>
        <EmptyState
          icon={icon}
          title="This screen is being built out"
          body={note}
          action={
            <Button
              variant="text"
              onClick={() => navigate('/dashboard')}
              sx={{ color: colors.primary }}
            >
              Back to dashboard
            </Button>
          }
        />
      </SectionCard>
    </>
  );
}
