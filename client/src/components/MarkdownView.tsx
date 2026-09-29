import { Fragment, type ReactNode } from 'react';
import { Box, Link, Typography } from '@mui/material';
import { colors } from '../theme/colors';
import { parseMarkdown, type MdInline } from '../utils/markdown';

/**
 * Renders a policy body (#110). Markdown bodies go through the safe subset in
 * utils/markdown.ts and become React elements, so nothing the author typed is
 * ever interpreted as HTML. Bodies written before Markdown existed are
 * `plain` and keep their line breaks exactly as typed.
 */
export default function MarkdownView({
  source,
  format = 'markdown',
}: {
  source: string;
  format?: 'markdown' | 'plain';
}) {
  if (format === 'plain') {
    return (
      <Typography sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
        {source}
      </Typography>
    );
  }

  const blocks = parseMarkdown(source);
  return (
    <Box sx={{ color: colors.text, lineHeight: 1.65 }}>
      {blocks.map((block, i) => {
        if (block.kind === 'heading') {
          const size = { 1: 22, 2: 18, 3: 16 }[block.level];
          return (
            <Typography
              key={i}
              component={`h${block.level + 1}` as 'h2' | 'h3' | 'h4'}
              sx={{
                fontSize: size,
                fontWeight: 650,
                color: colors.heading,
                mt: i === 0 ? 0 : 2.5,
                mb: 1,
              }}
            >
              {renderInline(block.children)}
            </Typography>
          );
        }
        if (block.kind === 'list') {
          const items = block.items.map((item, j) => (
            <Box component="li" key={j} sx={{ mb: 0.75 }}>
              {renderInline(item)}
            </Box>
          ));
          return block.ordered ? (
            <Box
              component="ol"
              key={i}
              start={block.start}
              sx={{ pl: 3.5, my: 1 }}
            >
              {items}
            </Box>
          ) : (
            <Box component="ul" key={i} sx={{ pl: 3.5, my: 1 }}>
              {items}
            </Box>
          );
        }
        return (
          <Typography key={i} sx={{ mb: 1.5, lineHeight: 1.65 }}>
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {renderInline(line)}
              </Fragment>
            ))}
          </Typography>
        );
      })}
    </Box>
  );
}

function renderInline(nodes: MdInline[]): ReactNode {
  return nodes.map((n, i) => {
    switch (n.kind) {
      case 'text':
        return <Fragment key={i}>{n.text}</Fragment>;
      case 'strong':
        return <strong key={i}>{renderInline(n.children)}</strong>;
      case 'em':
        return <em key={i}>{renderInline(n.children)}</em>;
      case 'code':
        return (
          <Box
            component="code"
            key={i}
            sx={{
              fontFamily: colors.fontMono,
              fontSize: '0.9em',
              backgroundColor: colors.surface2,
              px: 0.5,
              borderRadius: '4px',
            }}
          >
            {n.text}
          </Box>
        );
      case 'link': {
        const external = /^https?:/i.test(n.href);
        return (
          <Link
            key={i}
            href={n.href}
            {...(external
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
          >
            {renderInline(n.children)}
          </Link>
        );
      }
      default:
        return null;
    }
  });
}
