import { useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Link, Typography } from '@mui/material';
import { colors } from '../theme/colors';
import {
  DRAFT_NOTICE,
  LEGAL_DOCUMENTS,
  type LegalSlug,
} from '../content/legal';
import LegalLinks from '../components/LegalLinks';

/**
 * The Privacy Policy and Terms of Service (#75), both drafts pending legal
 * review. One page component, two documents, so they read the same way.
 */
export default function Legal({ slug }: { slug: LegalSlug }) {
  const doc = LEGAL_DOCUMENTS[slug];

  useEffect(() => {
    const previous = document.title;
    document.title = `${doc.title} (draft) | Minishift`;
    return () => {
      document.title = previous;
    };
  }, [doc.title]);

  return (
    <Box
      component="main"
      id="main"
      sx={{
        maxWidth: 760,
        mx: 'auto',
        px: { xs: 2, sm: 3 },
        py: { xs: 4, md: 6 },
        color: colors.text,
      }}
    >
      <Link
        component={RouterLink}
        to="/"
        underline="hover"
        sx={{ color: colors.secondary, fontSize: 14 }}
      >
        Minishift
      </Link>

      <Box
        role="note"
        sx={{
          mt: 2,
          mb: 3,
          p: 2,
          borderRadius: colors.radii.md,
          border: `1px solid ${colors.warning}`,
          backgroundColor: colors.warningSoft,
          color: colors.warningText,
          fontSize: 14,
          fontWeight: 600,
        }}
      >
        {DRAFT_NOTICE}
      </Box>

      <Typography
        component="h1"
        sx={{
          fontSize: { xs: 28, md: 34 },
          fontWeight: 700,
          color: colors.heading,
          letterSpacing: '-0.01em',
        }}
      >
        {doc.title}
      </Typography>
      <Typography sx={{ mt: 1, color: colors.secondary }}>
        {doc.summary}
      </Typography>
      <Typography sx={{ mt: 1, color: colors.secondary, fontSize: 14 }}>
        Draft written {doc.drafted}.
      </Typography>

      {doc.sections.map((section) => (
        <Box component="section" key={section.heading} sx={{ mt: 4 }}>
          <Typography
            component="h2"
            sx={{ fontSize: 20, fontWeight: 650, color: colors.heading, mb: 1 }}
          >
            {section.heading}
          </Typography>
          {section.items && (
            <Box component="ul" sx={{ pl: 3, my: 1 }}>
              {section.items.map((item) => (
                <Typography
                  component="li"
                  key={item}
                  sx={{ mb: 1, lineHeight: 1.65 }}
                >
                  {item}
                </Typography>
              ))}
            </Box>
          )}
          {section.paragraphs?.map((p) => (
            <Typography key={p} sx={{ mb: 1.5, lineHeight: 1.65 }}>
              {p}
            </Typography>
          ))}
        </Box>
      ))}

      <Box
        sx={{
          mt: 6,
          pt: 3,
          borderTop: `1px solid ${colors.border}`,
          fontSize: 14,
        }}
      >
        <LegalLinks />
      </Box>
    </Box>
  );
}
