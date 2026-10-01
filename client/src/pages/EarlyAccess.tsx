import { Link, Stack, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PageHead from '../components/ui/PageHead';
import SectionCard from '../components/ui/SectionCard';
import LegalLinks from '../components/LegalLinks';
import { colors } from '../theme/colors';

export const EARLY_ACCESS_CONTACT_EMAIL = 'hello.campsitestudio@gmail.com';

/*
 * What /billing shows while Minishift is a free early access build
 * (EARLY_ACCESS in src/earlyAccess.ts, on unless the build sets
 * REACT_APP_EARLY_ACCESS=false). Nothing is charged, so this page has no
 * prices, no plans and nothing to click that looks like it would charge.
 * Billing.tsx, with the plans and the Stripe checkout, is shown instead once a
 * build turns early access off.
 *
 * It says nothing about future pricing on purpose: no dates, no notice
 * periods, no discounts and no "free forever".
 */

const POINTS: readonly string[] = [
  "There's no billing set up, so there's nothing to pay and no card to enter.",
  'Every feature is included while Minishift is in early access, HR included.',
  "It's still being worked on, so things may change.",
];

export default function EarlyAccess() {
  return (
    <>
      <PageHead
        title="Early access"
        subtitle="Minishift is a free early access build."
      />
      <Stack spacing={2} sx={{ maxWidth: 720 }}>
        <SectionCard title="What that means for your venue">
          <Stack component="ul" spacing={1.25} sx={{ p: 0, m: 0 }}>
            {POINTS.map((point) => (
              <Stack
                component="li"
                key={point}
                direction="row"
                spacing={1}
                alignItems="flex-start"
                sx={{ listStyle: 'none' }}
              >
                <CheckCircleIcon
                  aria-hidden
                  fontSize="small"
                  color="success"
                  sx={{ mt: '1px' }}
                />
                <Typography variant="body2" sx={{ color: colors.text }}>
                  {point}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </SectionCard>

        <SectionCard title="Tell us what's working and what isn't">
          <Typography variant="body2" sx={{ color: colors.text }}>
            Feedback is welcome, especially about a roster the scheduler got
            wrong or a step that took longer than it should. Email{' '}
            <Link href={`mailto:${EARLY_ACCESS_CONTACT_EMAIL}`}>
              {EARLY_ACCESS_CONTACT_EMAIL}
            </Link>
            .
          </Typography>
        </SectionCard>

        <Typography variant="body2" sx={{ color: colors.secondary }}>
          Minishift keeps rosters inside the hour and rest limits you set. It
          does not interpret awards or work out pay, and it is not legal advice.
          The privacy policy and terms are drafts awaiting legal review:{' '}
          <LegalLinks />.
        </Typography>
      </Stack>
    </>
  );
}
