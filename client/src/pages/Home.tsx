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
import BackupOutlinedIcon from '@mui/icons-material/BackupOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import SyncAltOutlinedIcon from '@mui/icons-material/SyncAltOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';

import { getUser } from '../utils/sessionUtils';
import Reveal from '../components/Reveal';

/* Motion is presentational only: things fade and lift as they scroll into
   view. Nothing on this page animates to imply activity the product is not
   doing -- no counters ticking up, no shifts filling themselves in, no fake
   cursor. That would be a claim, and this page does not make claims it cannot
   keep. Every effect is disabled under prefers-reduced-motion. */

/* Copy is deliberately plain and specific. No buzzwords, no fake social proof,
   no "most popular" ribbons. The product is a dependable tool, not a pitch. */

const COMPLIANCE_LIMITS = [
  { cap: '12 hrs', label: 'maximum per shift, per day' },
  { cap: '152 hrs', label: 'maximum per employee per month' },
  { cap: '10 hrs', label: 'minimum rest between consecutive shifts' },
];

const FEATURES = [
  {
    icon: <BoltOutlinedIcon />,
    title: 'Auto-rostering that respects the law',
    body: 'Generate a week of shifts in seconds. The scheduler enforces 12-hour daily limits, 152-hour monthly caps and 10-hour rest periods — so you publish without a compliance worry.',
    featured: true,
  },
  {
    icon: <SyncAltOutlinedIcon />,
    title: 'Shift trading',
    body: 'Staff post shifts and propose swaps. Managers approve in a click, with a compliance check run before the swap is allowed through.',
  },
  {
    icon: <GavelOutlinedIcon />,
    title: 'Open-shift bidding',
    body: 'Post an open shift, let eligible staff bid, and assign the best fit by score — not by who shouted first in the group chat.',
  },
  {
    icon: <ShieldOutlinedIcon />,
    title: 'Compliance engine',
    body: 'Catches rest, hours and overlapping-assignment breaches before a roster is published, not after the fact.',
  },
  {
    icon: <GroupsOutlinedIcon />,
    title: 'HR & onboarding',
    badge: 'Pro',
    body: 'Invite staff with a code, walk them through onboarding, collect policies and acknowledgements, and track screenings — all tied to their roster profile.',
  },
  // Monitor is deliberately not advertised here. See Billing.tsx and
  // ROADMAP.md M4 -- the module is built but cannot be sold until the
  // surveillance-law sign-off lands.
];

const RELIABILITY = [
  {
    icon: <ShieldOutlinedIcon />,
    title: 'Compliance, enforced — not advisory',
    body: 'Every roster, trade and bid is validated against Australian labour limits before it is saved. The system refuses to let you publish a roster that breaches a rule.',
  },
  {
    icon: <HistoryOutlinedIcon />,
    title: 'Audit trail on every change',
    body: 'Each roster version, swap and assignment is recorded. When something shifts at the last minute, you can see who changed what and when.',
  },
  {
    icon: <LockOutlinedIcon />,
    title: 'Tenant isolation by design',
    body: 'Every record is scoped to your company. Staff in one venue cannot see another venue’s roster, shifts or people.',
  },
  {
    icon: <BackupOutlinedIcon />,
    title: 'Your data stays recoverable',
    body: 'Postgres with nightly backups. If a manager deletes the wrong shift, the week is not gone.',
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
    title: 'Generate a compliant roster',
    body: 'The scheduler fills the week against your rules and your staff’s availability.',
  },
  {
    n: '03',
    title: 'Staff trade and bid',
    body: 'Publish. Staff handle swaps and open shifts themselves — you just approve.',
  },
];

const FAQS = [
  {
    q: 'Do I need a credit card to start?',
    a: 'No. The 14-day trial needs no card. Add one only when you decide to keep publishing rosters past the trial.',
  },
  {
    q: 'Can staff swap shifts without me?',
    a: 'Staff post trades and propose swaps themselves. You approve each one — with a compliance check run automatically before it goes through.',
  },
  {
    q: 'Does it handle Australian compliance rules?',
    a: 'Yes. The scheduler enforces configurable limits: 12-hour daily max, 152-hour monthly cap, 10-hour rest period, and no overlapping assignments. All editable in Settings.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. Manage or cancel your subscription in the self-serve Stripe portal — no email back-and-forth.',
  },
];

const PLANS = [
  {
    tier: 'Small',
    price: '$29',
    unit: '/mo · up to 25 staff',
    desc: 'For a single venue running weekly rosters.',
    features: [
      'Auto-scheduler + compliance engine',
      'Shift trading and bidding',
      'Availability and time-off',
      'Roster templates',
    ],
    cta: 'Start free trial',
  },
  {
    tier: 'Pro',
    price: '$69',
    unit: '/mo · up to 100 staff',
    desc: 'For growing teams that need HR on top of rosters.',
    features: [
      'Everything in Small',
      'Onboarding and offboarding pipelines',
      'Versioned policies + acknowledgements',
      'Screenings and enriched profiles',
      'Reporting and violation feed',
    ],
    cta: 'Start free trial',
    recommended: true,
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
              Auto-generate a compliant roster, let staff trade and bid for
              shifts, and handle onboarding and policies in one place. Built for
              Australian small businesses with shift workers.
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
              <span>14-day free trial</span>
              <Box component="span" sx={{ opacity: 0.4 }}>
                ·
              </Box>
              <span>no card required</span>
              <Box component="span" sx={{ opacity: 0.4 }}>
                ·
              </Box>
              <span>cancel anytime</span>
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
            Configurable in Settings. The scheduler will not publish a roster
            that breaks them.
          </Typography>
        </Reveal>
      </Section>

      {/* Features — bento, varied sizes */}
      <Section
        id="features"
        heading={
          <SectionHeading
            title="Everything you need to run the floor."
            subtitle="Stop wrestling spreadsheets and group chats. Minishift covers scheduling, swaps and HR in one quiet, fast tool."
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
            title="Simple pricing. Cancel anytime."
            subtitle="14-day free trial on every plan. No credit card to start."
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
          {PLANS.map((p, i) => (
            <Reveal key={p.tier} delay={i * 90}>
              <Box
                sx={{
                  p: 4,
                  height: '100%',
                  border: '1px solid',
                  borderColor: p.recommended ? 'primary.main' : 'divider',
                  borderRadius: 2,
                  bgcolor: 'background.paper',
                  position: 'relative',
                  boxShadow: p.recommended
                    ? '0 1px 3px rgba(0,0,0,0.06)'
                    : 'none',
                  transition: 'transform 240ms ease, box-shadow 240ms ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 16px 34px -20px rgba(15,23,42,0.5)',
                  },
                  '@media (prefers-reduced-motion: reduce)': {
                    transition: 'none',
                    '&:hover': { transform: 'none' },
                  },
                }}
              >
                {p.recommended && (
                  <Typography
                    sx={{
                      position: 'absolute',
                      top: 16,
                      right: 16,
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'primary.main',
                    }}
                  >
                    Recommended
                  </Typography>
                )}
                <Typography
                  sx={{ fontWeight: 600, color: 'text.secondary', mb: 1 }}
                >
                  {p.tier}
                </Typography>
                <Typography sx={{ mb: 1.5 }}>
                  <Box component="span" sx={{ fontWeight: 700, fontSize: 32 }}>
                    {p.price}
                  </Box>
                  <Box
                    component="span"
                    sx={{ color: 'text.secondary', fontSize: 14, ml: 0.5 }}
                  >
                    {p.unit}
                  </Box>
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 3 }}
                >
                  {p.desc}
                </Typography>
                <Stack spacing={1.5} sx={{ mb: 3 }}>
                  {p.features.map((feat) => (
                    <Stack
                      key={feat}
                      direction="row"
                      spacing={1.5}
                      alignItems="flex-start"
                    >
                      <CheckIcon
                        sx={{ fontSize: 18, color: 'success.main', mt: '2px' }}
                      />
                      <Typography variant="body2">{feat}</Typography>
                    </Stack>
                  ))}
                </Stack>
                <Button
                  variant={p.recommended ? 'contained' : 'outlined'}
                  fullWidth
                  onClick={() => navigate('/register')}
                >
                  {p.cta}
                </Button>
              </Box>
            </Reveal>
          ))}
        </Box>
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
            <Typography sx={{ color: 'rgba(255,255,255,0.8)', mb: 3 }}>
              Free for 14 days. No card.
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
