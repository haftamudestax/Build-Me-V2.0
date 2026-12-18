import { Box, Link, Typography } from "@mui/material";

import type { DetailField, DetailSection } from "./recordPresentation";

export function FieldList({ fields }: { fields: readonly DetailField[] }) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          sm: "repeat(2, minmax(0, 1fr))",
        },
        columnGap: 3,
        rowGap: 1.75,
      }}
    >
      {fields.map((field) => (
        <Box
          key={field.key}
          sx={{ minWidth: 0, gridColumn: field.wide ? "1 / -1" : "auto" }}
        >
          <Typography component="dt" variant="caption" color="text.secondary">
            {field.label}
          </Typography>

          <Typography
            component="dd"
            variant="body2"
            sx={{
              m: 0,
              mt: 0.25,
              lineHeight: 1.7,
              overflowWrap: "anywhere",
              whiteSpace: field.wide ? "pre-wrap" : "normal",
              fontFamily: field.mono ? "monospace" : undefined,
            }}
          >
            {field.href ? (
              <Link
                href={field.href}
                sx={{ color: "inherit", fontWeight: 600 }}
              >
                {field.value}
              </Link>
            ) : (
              field.value
            )}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

export function DetailSections({
  sections,
}: {
  sections: readonly DetailSection[];
}) {
  return (
    <>
      {sections.map((section) => (
        <Box
          component="section"
          key={section.id}
          aria-labelledby={`detail-section-${section.id}`}
          sx={{ mb: 3, "&:last-of-type": { mb: 0 } }}
        >
          <Typography
            id={`detail-section-${section.id}`}
            component="h3"
            variant="subtitle2"
            sx={{
              mb: 1.25,
              pb: 0.75,
              fontWeight: 800,
              borderBottom: "2px solid var(--color-light-yellow, #F7B733)",
            }}
          >
            {section.title}
          </Typography>

          <FieldList fields={section.fields} />
        </Box>
      ))}
    </>
  );
}
