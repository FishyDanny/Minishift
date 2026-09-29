import { useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Divider,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import BalanceOutlinedIcon from '@mui/icons-material/BalanceOutlined';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import SyncAltOutlinedIcon from '@mui/icons-material/SyncAltOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';

import { getUser } from '../utils/sessionUtils';
import Reveal from '../components/Reveal';
import {
  PLANS,
  PLAN_ORDER,
  TRIAL_DAYS,
  formatPlanPrice,
} from '@shared/types/plans';

const CONTACT_EMAIL = 'hello.campsitestudio@gmail.com';

/* Motion is presentational only: things fade and lift as they scroll into
   view. Nothing on this page animates to imply activity the product is not
   doing -- no counters ticking up, no shifts filling themselves in, no fake
   cursor. That would be a claim, and this page does not make claims it cannot
   keep. Every effect is disabled under prefers-reduced-motion. */

/* Copy is deliberately plain and specific. No buzzwords, no fake social proof,
   no "most popular" ribbons. The product is a dependable tool, not a pitch. */

const COMPLIANCE_LIMITS = [
  { cap: '12 hrs', label: 'most any one person works in a day' },
  { cap: '152 hrs', label: 'most any one person works in a month' },
  { cap: '10 hrs', label: 'least rest between one shift and the next' },
];

const FEATURES = [
  {
    icon: <BoltOutlinedIcon />,
    title: 'Auto-rostering inside the limits you set',
    body: 'Fill a week of open shifts in seconds. The scheduler will not assign anyone past your daily and monthly hour limits or inside your rest period, and it spreads the hours across the people who are available instead of piling them on one.',
    featured: true,
  },
  {
    icon: <SyncAltOutlinedIcon />,
    title: 'Shift trading',
    body: 'Staff post shifts and propose swaps. You approve each one, and the swap is checked against your hour and rest limits first.',
  },
  {
    icon: <GavelOutlinedIcon />,
    title: 'Open-shift bidding',
    body: 'Open a shift for bidding, see who wants it, and assign it in the app instead of the group chat. A bid that would break your hour or rest limits is refused.',
  },
  {
    icon: <ShieldOutlinedIcon />,
    title: 'A check before you publish',
    body: 'Publishing re-reads the week and lists anyone over a daily or monthly limit or short on rest, including shifts you assigned by hand. You decide whether to publish.',
  },
  {
    icon: <GroupsOutlinedIcon />,
    title: 'HR & onboarding',
    badge: 'Pro',
    body: 'Invite staff with a code, walk them through an onboarding checklist, collect policy acknowledgements and track screenings, all on their roster profile.',
  },
  // Monitor is deliberately not advertised here. See Billing.tsx and
  // ROADMAP.md M4 -- the module is built but cannot be sold until the
  // surveillance-law sign-off lands.
];

const RELIABILITY = [
  {
    icon: <ShieldOutlinedIcon />,
    title: 'Your limits are hard rules for the scheduler',
    body: 'The auto-scheduler cannot assign a shift that breaks your daily cap, monthly cap or rest period. If that means a shift stays open, it stays open.',
  },
  {
    icon: <HelpOutlineOutlinedIcon />,
    title: 'It tells you why a shift is still open',
    body: 'For every shift it could not fill, you see each person and what ruled them out: not available, already over the day, short on rest.',
  },
  {
    icon: <BalanceOutlinedIcon />,
    title: 'Hours shared out, not piled up',
    body: 'Once it has filled what it can, the scheduler spreads the hours across everyone available, so one keen casual does not end up with the whole week.',
  },
  {
    icon: <ReceiptLongOutlinedIcon />,
    title: 'A receipt every time you publish',
    body: 'Each publish saves who published, when, the limits in force and what the check found, so you can look back at exactly what went out.',
  },
];

const STEPS = [
  {
    n: '01',
    title: 'Add your crew',
    body: 'Set roles, availability and employment types. Invite staff with a code — they self-onboard.',
  },
  {
    n: '02',
    title: 'Fill the week',
    body: 'The scheduler fills open shifts from your staff’s availability, inside your limits, and explains any it could not fill.',
  },
  {
    n: '03',
    title: 'Staff trade and bid',
    body: 'Publish, then staff handle swaps and open shifts themselves. You approve.',
  },
];

const FAQS = [
  {
    q: 'What does it cost?',
    a: `Planned pricing is ${formatPlanPrice(PLANS.small)} for up to ${PLANS.small.staffLimit} staff, or ${formatPlanPrice(PLANS.pro)} for up to ${PLANS.pro.staffLimit} staff with HR, after a ${TRIAL_DAYS}-day trial. Payments are not switched on yet, so there is nothing to pay and no card to enter. Every workspace gets the Pro features for now.`,
  },
  {
    q: 'Can staff swap shifts without me?',
    a: 'Staff post trades and propose swaps themselves. You approve each one, and it is checked against your hour and rest limits before it goes through.',
  },
  {
    q: 'Does it know my award?',
    a: 'No. Minishift enforces the limits you set (by default 12 hours a day, 152 hours a month and 10 hours between shifts). It does not interpret awards or work out pay rates, and it is not legal advice. Check your award, or the Fair Work Ombudsman, for what applies to your staff.',
  },
  {
    q: 'Do my staff get notified?',
    a: 'Not yet. Staff see their shifts when they sign in. Email notifications are planned.',
  },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      sx={{
        color: 'primary.main',
        fontWeight: 600,
        fontSize: 13,
        letterSpacing: '0.02em',
        mb: 2,
      }}
    >
      <Box
        component="span"
        sx={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          bgcolor: 'primary.main',
          display: 'inline-block',
        }}
      />
      <Typography
        component="span"
        sx={{ color: 'primary.main', fontWeight: 600, fontSize: 13 }}
      >
        {children}
      </Typography>
    </Stack>
  );
}

function SectionHeading({
  title,
  subtitle,
  align = 'left',
}: {
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
}) {
  return (
    <Box
      sx={{
        textAlign: align,
        maxWidth: align === 'center' ? 'none' : 720,
        mb: 5,
      }}
    >
      <Typography variant="h4" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography
          variant="body1"
          color="text.secondary"
          sx={{ fontSize: 17 }}
        >
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

export default function Home() {
  const navigate = useNavigate();

  useEffect(() => {
    const u = getUser();
    if (u) navigate('/dashboard', { replace: true });
  }, [navigate]);

  return (
    <Box
      component="main"
      sx={{
        bgcolor: 'background.default',
        color: 'text.primary',
        minHeight: 'calc(100vh - 64px)',
      }}
    >
      {/* Sticky top bar. Without it the only "Log in" was in the footer, at
          the bottom of a 4,600px page — a returning user had to scroll the
          entire marketing site to sign in. */}
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          backdropFilter: 'blur(8px)',
          backgroundColor: 'rgba(250, 250, 248, 0.85)',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box
          sx={{
            maxWidth: 1180,
            mx: 'auto',
            px: { xs: 3, md: 6 },
            height: 60,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Typography
            component={RouterLink}
            to="/"
            sx={{
              fontSize: 16,
              fontWeight: 700,
              color: 'text.primary',
              textDecoration: 'none',
              letterSpacing: '-0.01em',
            }}
          >
            Minishift
          </Typography>
          <Box sx={{ flex: 1 }} />
          <Button
            component={RouterLink}
            to="/login"
            variant="text"
            sx={{ fontWeight: 600 }}
          >
            Log in
          </Button>
          <Button component={RouterLink} to="/register" variant="contained">
            Start free trial
          </Button>
        </Box>
      </Box>

      {/* Hero — asymmetric, left copy / right product window */}
      <Box
        sx={{
          maxWidth: 1180,
          mx: 'auto',
          px: { xs: 3, md: 6 },
          py: { xs: 5, md: 9 },
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1.05fr 0.95fr' },
          gap: { xs: 5, md: 8 },
          alignItems: 'center',
        }}
      >
        <Box>
          <Reveal>
            <Eyebrow>Rostering &amp; HR for shift crews</Eyebrow>
          </Reveal>
          <Reveal delay={80}>
            <Typography
              variant="h2"
              sx={{
                fontWeight: 700,
                lineHeight: 1.1,
                mb: 2.5,
                fontSize: { xs: 34, md: 44 },
              }}
            >
              Roster your crew in minutes —{' '}
              <em style={{ fontStyle: 'italic' }}>not your whole weekend.</em>
            </Typography>
          </Reveal>
          <Reveal delay={160}>
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ fontSize: 17, maxWidth: 520, mb: 4 }}
            >
              Minishift fills next week’s open shifts from your staff’s
              availability without breaking your hour and rest limits, and tells
              you why any shift is still open. Built for Australian cafés, gyms
              and clinics with 5 to 100 shift staff.
            </Typography>
          </Reveal>
          <Reveal delay={240}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              alignItems={{ sm: 'center' }}
            >
              <Button
                variant="contained"
                size="large"
                onClick={() => navigate('/register')}
                sx={{ px: 3.5, py: 1.25, fontSize: 15 }}
              >
                Start 14-day trial
              </Button>
              <Button
                variant="text"
                onClick={() => navigate('/login')}
                sx={{ color: 'text.secondary', fontWeight: 600, fontSize: 14 }}
              >
                See how it works →
              </Button>
            </Stack>
          </Reveal>
          <Reveal delay={320}>
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ mt: 3, color: 'text.secondary', fontSize: 13.5 }}
            >
              <span>No card</span>
              <Box component="span" sx={{ opacity: 0.4 }}>
                ·
              </Box>
              <span>Payments not switched on yet</span>
            </Stack>
          </Reveal>
        </Box>

        {/* The window itself fades in, but nothing inside it moves: it is a
            still of the real UI, not a simulation of someone using it. */}
        <Reveal delay={200} distance={22}>
          <ProductWindow />
        </Reveal>
      </Box>

      {/* Honest proof line instead of fake logos */}
      <Box sx={{ textAlign: 'center', pb: 3 }}>
        <Reveal delay={400}>
          <Typography
            sx={{
              color: 'text.secondary',
              fontSize: 12.5,
              fontFamily:
                '"JetBrains Mono", "SFMono-Regular", Menlo, monospace',
              opacity: 0.8,
            }}
          >
            Built for cafés · restaurants · retail · gyms · clinics · hospo —
            across Australia
          </Typography>
        </Reveal>
      </Box>

      <Divider sx={{ mx: { xs: 3, md: 6 }, opacity: 0.5 }} />

      {/* Reliability — why you can depend on it */}
      <Section
        id="reliability"
        heading={
          <SectionHeading
            title="Built to be depended on."
            subtitle="Rosters are how people know when they work. That makes the tool one you have to trust — so trust is designed in, not bolted on."
          />
        }
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 3,
          }}
        >
          {RELIABILITY.map((r, i) => (
            <Reveal key={r.title} delay={i * 70}>
              <Box
                sx={{
                  p: 3,
                  height: '100%',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  bgcolor: 'background.paper',
                }}
              >
                <Box sx={{ color: 'primary.main', mb: 1.5 }}>{r.icon}</Box>
                <Typography sx={{ fontWeight: 600, mb: 1, fontSize: 16 }}>
                  {r.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {r.body}
                </Typography>
              </Box>
            </Reveal>
          ))}
        </Box>
      </Section>

      {/* Compliance specifics — real numbers */}
      <Section
        id="compliance"
        heading={<SectionHeading title="The rules it enforces, by default." />}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: 3,
          }}
        >
          {COMPLIANCE_LIMITS.map((c, i) => (
            <Reveal key={c.cap} delay={i * 80}>
              <Box
                sx={{
                  textAlign: 'center',
                  height: '100%',
                  p: { xs: 3, md: 5 },
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  bgcolor: 'background.paper',
                }}
              >
                <Typography
                  sx={{
                    fontWeight: 700,
                    fontSize: { xs: 34, md: 40 },
                    color: 'primary.main',
                  }}
                >
                  {c.cap}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1 }}
                >
                  {c.label}
                </Typography>
              </Box>
            </Reveal>
          ))}
        </Box>
        <Reveal delay={240}>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 3, textAlign: 'center', fontSize: 13 }}
          >
            Change them in Settings. The auto-scheduler will not assign a shift
            that breaks them, and the publish check flags any shift assigned by
            hand that does. These are your limits, not an award interpretation.
          </Typography>
        </Reveal>
      </Section>

      {/* Features — bento, varied sizes */}
      <Section
        id="features"
        heading={
          <SectionHeading
            title="What it does."
            subtitle="Rostering first. Swaps, bidding and HR sit around it so the week does not end up back in a spreadsheet and a group chat."
          />
        }
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: 3,
          }}
        >
          {FEATURES.map((f, i) => (
            <Reveal
              key={f.title}
              delay={i * 70}
              sx={{
                gridColumn: f.featured ? { md: 'span 3' } : undefined,
              }}
            >
              <Box
                sx={{
                  p: 3,
                  height: '100%',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  bgcolor: 'background.paper',
                  display: f.featured ? 'flex' : 'block',
                  gap: f.featured ? 3 : 0,
                  alignItems: 'flex-start',
                  transition:
                    'transform 240ms ease, box-shadow 240ms ease, border-color 240ms ease',
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    borderColor: 'primary.main',
                    boxShadow: '0 12px 28px -18px rgba(15,23,42,0.45)',
                  },
                  '@media (prefers-reduced-motion: reduce)': {
                    transition: 'none',
                    '&:hover': { transform: 'none' },
                  },
                }}
              >
                <Box
                  sx={{
                    color: 'primary.main',
                    mb: f.featured ? 0 : 1.5,
                    '& .MuiSvgIcon-root': { fontSize: f.featured ? 36 : 24 },
                  }}
                >
                  {f.icon}
                </Box>
                <Box>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    sx={{ mb: 1 }}
                  >
                    <Typography sx={{ fontWeight: 600, fontSize: 16 }}>
                      {f.title}
                    </Typography>
                    {f.badge && (
                      <Box
                        sx={{
                          fontSize: 11,
                          fontWeight: 600,
                          px: 1,
                          py: 0.25,
                          borderRadius: 1,
                          bgcolor: 'divider',
                          color: 'text.secondary',
                        }}
                      >
                        {f.badge}
                      </Box>
                    )}
                  </Stack>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      fontSize: f.featured ? 16 : 14,
                      maxWidth: f.featured ? 760 : 'none',
                    }}
                  >
                    {f.body}
                  </Typography>
                </Box>
              </Box>
            </Reveal>
          ))}
        </Box>
      </Section>

      {/* How it works */}
      <Section
        id="product"
        heading={
          <SectionHeading title="From empty week to published roster in three moves." />
        }
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: 3,
          }}
        >
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 110}>
              <Box sx={{ p: 3 }}>
                <Typography
                  sx={{
                    fontFamily:
                      '"JetBrains Mono", "SFMono-Regular", Menlo, monospace',
                    color: 'primary.main',
                    fontWeight: 700,
                    mb: 1.5,
                  }}
                >
                  {s.n}
                </Typography>
                <Typography sx={{ fontWeight: 600, mb: 1, fontSize: 17 }}>
                  {s.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {s.body}
                </Typography>
              </Box>
            </Reveal>
          ))}
        </Box>
      </Section>

      {/* Pricing — no "most popular" ribbon, honest about planned add-ons */}
      <Section
        id="pricing"
        heading={
          <SectionHeading
            title="Planned pricing."
            subtitle={`A flat price per venue, not per person, after a ${TRIAL_DAYS}-day trial. Payments are not switched on yet, so every workspace gets the Pro features for now.`}
          />
        }
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 3,
            maxWidth: 760,
            mx: 'auto',
          }}
        >
          {PLAN_ORDER.map((tier, i) => {
            const p = PLANS[tier];
            const recommended = tier === 'pro';
            return (
              <Reveal key={p.tier} delay={i * 90}>
                <Box
                  sx={{
                    p: 4,
                    height: '100%',
                    border: '1px solid',
                    borderColor: recommended ? 'primary.main' : 'divider',
                    borderRadius: 2,
                    bgcolor: 'background.paper',
                  }}
                >
                  <Typography
                    sx={{ fontWeight: 600, color: 'text.secondary', mb: 1 }}
                  >
                    {p.name}{' '}
                    <Box
                      component="span"
                      sx={{ fontSize: 12, fontWeight: 500, ml: 0.5 }}
                    >
                      planned
                    </Box>
                  </Typography>
                  <Typography sx={{ mb: 1.5 }}>
                    <Box
                      component="span"
                      sx={{ fontWeight: 700, fontSize: 32 }}
                    >
                      A${p.priceAudMonthly}
                    </Box>
                    <Box
                      component="span"
                      sx={{ color: 'text.secondary', fontSize: 14, ml: 0.5 }}
                    >
                      /month · up to {p.staffLimit} staff
                    </Box>
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 3 }}
                  >
                    {p.summary}
                  </Typography>
                  <Stack component="ul" spacing={1.5} sx={{ mb: 1, p: 0 }}>
                    {p.features.map((feat) => (
                      <Stack
                        component="li"
                        key={feat}
                        direction="row"
                        spacing={1.5}
                        alignItems="flex-start"
                        sx={{ listStyle: 'none' }}
                      >
                        <CheckIcon
                          aria-hidden
                          sx={{
                            fontSize: 18,
                            color: 'success.main',
                            mt: '2px',
                          }}
                        />
                        <Typography variant="body2">{feat}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Box>
              </Reveal>
            );
          })}
        </Box>
        <Reveal delay={200}>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 3, textAlign: 'center', fontSize: 13.5 }}
          >
            Payments aren’t switched on yet. Prices are in AUD and GST-free
            until the business registers for GST. Questions or want to be told
            when billing starts?{' '}
            <Link href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</Link>
          </Typography>
        </Reveal>
      </Section>

      {/* FAQ */}
      <Section heading={<SectionHeading title="Questions" />}>
        <Box sx={{ maxWidth: 720, mx: 'auto' }}>
          {FAQS.map((f, i) => (
            <Reveal key={f.q} delay={i * 60} distance={12}>
              <Box
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  px: 2.5,
                  py: 2,
                  mb: 1.5,
                  bgcolor: 'background.paper',
                }}
              >
                <Typography sx={{ fontWeight: 600, mb: 1 }}>{f.q}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {f.a}
                </Typography>
              </Box>
            </Reveal>
          ))}
        </Box>
      </Section>

      {/* Final CTA */}
      <Box sx={{ maxWidth: 1180, mx: 'auto', px: { xs: 3, md: 6 }, pb: 8 }}>
        <Reveal distance={24}>
          <Box
            sx={{
              bgcolor: 'primary.main',
              color: '#fff',
              borderRadius: 3,
              px: { xs: 3, md: 6 },
              py: { xs: 5, md: 7 },
              textAlign: 'center',
            }}
          >
            <Typography
              variant="h4"
              sx={{
                color: '#fff',
                fontWeight: 700,
                maxWidth: 560,
                mx: 'auto',
                mb: 2,
              }}
            >
              Stop spending your Sunday on next week’s roster.
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.85)', mb: 3 }}>
              Free while payments are off. No card.
            </Typography>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/register')}
              sx={{
                bgcolor: '#fff',
                color: 'primary.main',
                px: 3.5,
                py: 1.25,
                fontSize: 15,
                '&:hover': { bgcolor: '#f1f5f9' },
              }}
            >
              Start free trial
            </Button>
          </Box>
        </Reveal>
      </Box>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          borderTop: '1px solid',
          borderColor: 'divider',
          px: { xs: 3, md: 6 },
          py: 4,
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
          >
            <Typography sx={{ fontWeight: 600 }}>Minishift</Typography>
            <Stack direction="row" spacing={3}>
              <Link href="#features" underline="none" color="text.secondary">
                Features
              </Link>
              <Link href="#pricing" underline="none" color="text.secondary">
                Pricing
              </Link>
              <Link
                component="button"
                onClick={() => navigate('/login')}
                underline="none"
                color="text.secondary"
              >
                Log in
              </Link>
              <Link
                component="button"
                onClick={() => navigate('/register')}
                underline="none"
                color="text.secondary"
              >
                Start trial
              </Link>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              © 2026 Minishift
            </Typography>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}

function Section({
  id,
  heading,
  children,
}: {
  id?: string;
  heading: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Box
      id={id}
      sx={{
        maxWidth: 1180,
        mx: 'auto',
        px: { xs: 3, md: 6 },
        py: { xs: 6, md: 8 },
      }}
    >
      {/* Only the heading reveals here. The items inside each section stagger
          themselves, and wrapping them in a second Reveal would multiply the
          two fades together and blur the stagger into one soft blob. */}
      <Reveal>{heading}</Reveal>
      {children}
    </Box>
  );
}

/* A static representation of the app. Its container fades in with the rest of
   the hero, but nothing inside here moves: no fake cursors, no numbers
   counting up, no shifts filling themselves in. It is a still of what a
   manager actually sees, and animating it into a simulated live feed would
   turn a screenshot into a claim. */
function ProductWindow() {
  const nav = ['Dashboard', 'Roster', 'Scheduler', 'Trading', 'Bidding', 'HR'];
  return (
    <Box
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        overflow: 'hidden',
        boxShadow: '0 10px 30px -12px rgba(15,23,42,0.18)',
      }}
    >
      {/* window bar */}
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{
          px: 2,
          py: 1.25,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', gap: 0.75 }}>
          {[0, 1, 2].map((i) => (
            <Box
              key={i}
              sx={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                bgcolor: 'divider',
              }}
            />
          ))}
        </Box>
        <Typography
          sx={{
            ml: 1.5,
            fontSize: 12,
            color: 'text.secondary',
            fontFamily: '"JetBrains Mono", "SFMono-Regular", Menlo, monospace',
          }}
        >
          minishift.app/roster
        </Typography>
      </Stack>

      {/* body */}
      <Box sx={{ display: 'grid', gridTemplateColumns: '140px 1fr' }}>
        {/* sidebar */}
        <Stack
          spacing={0.5}
          sx={{
            borderRight: '1px solid',
            borderColor: 'divider',
            py: 2,
            px: 1.5,
          }}
        >
          {nav.map((item, i) => (
            <Box
              key={item}
              sx={{
                px: 1.5,
                py: 1,
                borderRadius: 1,
                fontSize: 13,
                fontWeight: i === 0 ? 600 : 400,
                color: i === 0 ? 'primary.main' : 'text.secondary',
                bgcolor: i === 0 ? 'rgba(99,102,241,0.08)' : 'transparent',
              }}
            >
              {item}
            </Box>
          ))}
        </Stack>

        {/* main */}
        <Box sx={{ p: 2.5 }}>
          {/* KPI row */}
          <Stack direction="row" spacing={2} sx={{ mb: 2.5 }}>
            {[
              { l: 'Shifts', v: '38' },
              { l: 'Unfilled', v: '5' },
              { l: 'Alerts', v: '1' },
            ].map((k) => (
              <Box
                key={k.l}
                sx={{
                  flex: 1,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 1.5,
                  px: 1.5,
                  py: 1.25,
                }}
              >
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                  {k.l}
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 20 }}>
                  {k.v}
                </Typography>
              </Box>
            ))}
          </Stack>

          {/* mini calendar */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gap: 1,
            }}
          >
            {[
              { d: 'M', shifts: [false, false] },
              { d: 'T', shifts: [false, true] },
              { d: 'W', shifts: [false, false] },
              { d: 'T', shifts: [false, false] },
              { d: 'F', shifts: [true, false] },
            ].map((day) => (
              <Box
                key={day.d}
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 1.5,
                  p: 1.25,
                }}
              >
                <Typography
                  sx={{ fontSize: 11, color: 'text.secondary', mb: 1 }}
                >
                  {day.d}
                </Typography>
                <Stack spacing={0.75}>
                  {day.shifts.map((on, j) => (
                    <Box
                      key={j}
                      sx={{
                        height: 14,
                        borderRadius: 0.75,
                        bgcolor: on ? 'primary.main' : 'divider',
                      }}
                    />
                  ))}
                </Stack>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
