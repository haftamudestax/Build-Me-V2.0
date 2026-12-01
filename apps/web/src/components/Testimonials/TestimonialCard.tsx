import { Avatar, Box, Chip, Rating, Typography } from "@mui/material";

import { getInitials, type Testimonial } from "../../utils/testimonialsData";

interface TestimonialCardProps {
  testimonial: Testimonial;
}

export function TestimonialCard({ testimonial }: TestimonialCardProps) {
  const { author, role, quote, serviceTypes = [], result } = testimonial;

  return (
    <Box
      component="article"
      aria-label={`Testimonial from ${author}`}
      data-testid="testimonial-card"
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        p: 2.5,
        border: 1,
        borderColor: "var(--color-dark-yellow)",
        borderRadius: 2,
        bgcolor: "#FFFFFF",
        transition: "border-color 0.2s, box-shadow 0.2s",
        "&:hover": {
          borderColor: "var(--color-black)",
          boxShadow: 2,
          bgcolor: "#FAF8F5",
        },
      }}
    >
      {/* Author name and role */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          minWidth: 0,
        }}
      >
        <Avatar
          aria-hidden="true"
          sx={{
            width: 48,
            height: 48,
            borderRadius: 0,
            bgcolor: "var(--color-light-yellow)",
            color: "var(--color-black)",
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {getInitials(author)}
        </Avatar>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 700,
              lineHeight: 1.3,
              overflowWrap: "anywhere",
            }}
          >
            {author}
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ overflowWrap: "anywhere" }}
          >
            {role}
          </Typography>
        </Box>
      </Box>

      <Box
        role="group"
        aria-label="Services"
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          alignItems: "start",
          gap: 0.75,
          width: "100%",
          minWidth: 0,
        }}
      >
        {serviceTypes.slice(0, 3).map((service) => (
          <Chip
            key={service}
            label={service}
            size="small"
            sx={{
              width: "fit-content",
              maxWidth: "100%",
              height: "auto",
              borderRadius: 0,
              bgcolor: "var(--color-dark-yellow)",
              color: "var(--color-black)",
              fontWeight: 600,
              fontSize: "0.7rem",
              "& .MuiChip-label": {
                display: "block",
                whiteSpace: "normal",
                overflowWrap: "anywhere",
                px: 1,
                py: 0.5,
                lineHeight: 1.4,
              },
            }}
          />
        ))}
      </Box>

      <Box>
        <Rating
          value={5}
          readOnly
          size="small"
          aria-label="5 out of 5 stars"
          sx={{ color: "#F59E0B" }}
        />
      </Box>

      <Typography
        component="blockquote"
        variant="body2"
        sx={{
          m: 0,
          lineHeight: 1.7,
          overflowWrap: "anywhere",
          display: "-webkit-box",
          WebkitLineClamp: 3,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
          minHeight: "5.1em",
        }}
      >
        &ldquo;{quote}&rdquo;
      </Typography>

      {result && (
        <Box
          sx={{
            mt: "auto",
            pt: 1.5,
            px: 1.5,
            pb: 1,
            borderColor: "divider",
            borderRadius: "9999px",
            minWidth: 0,
            background:
              "linear-gradient(90deg, var(--color-light-yellow) 0%, var(--color-dark-yellow) 55%, white 100%)",
            color: "var(--color-black)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              minWidth: 0,
            }}
          >
            <Typography
              variant="body2"
              data-testid="testimonial-result"
              title={result}
              sx={{
                minWidth: 0,
                flex: 1,
                color: "var(--color-black)",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              {result}
            </Typography>
          </Box>
        </Box>
      )}
    </Box>
  );
}
