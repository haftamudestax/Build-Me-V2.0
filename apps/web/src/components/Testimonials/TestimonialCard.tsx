import { useLayoutEffect, useRef, useState } from "react";
import { Avatar, Box, Chip, Rating, Typography } from "@mui/material";

import { getInitials, type Testimonial } from "../../utils/testimonialsData";

interface TestimonialCardProps {
  testimonial: Testimonial;
}

const MAX_QUOTE_LINES = 3;

function getCompleteSentences(text: string): string[] {
  return (
    text
      .match(/[^.!?]+[.!?]+(?:["'”’)]*)/g)
      ?.map((sentence) => sentence.trim()) ?? []
  );
}

export function TestimonialCard({ testimonial }: TestimonialCardProps) {
  const { author, role, quote, serviceTypes = [], result } = testimonial;

  const quoteContainerRef = useRef<HTMLDivElement>(null);
  const measurementRef = useRef<HTMLParagraphElement>(null);

  const [displayQuote, setDisplayQuote] = useState(quote);

  useLayoutEffect(() => {
    const container = quoteContainerRef.current;
    const measurement = measurementRef.current;

    if (!container || !measurement) return;

    const sentences = getCompleteSentences(quote);

    const updateQuote = () => {
      const width = container.clientWidth;

      if (!width || sentences.length === 0) {
        setDisplayQuote(quote);
        return;
      }

      measurement.style.width = `${width}px`;

      const computedStyle = window.getComputedStyle(measurement);
      const lineHeight = Number.parseFloat(computedStyle.lineHeight);

      if (!Number.isFinite(lineHeight)) {
        setDisplayQuote(quote);
        return;
      }

      let completeQuote = "";

      for (const sentence of sentences) {
        const candidate = completeQuote
          ? `${completeQuote} ${sentence}`
          : sentence;

        // Measure the text without quotation marks.
        measurement.textContent = candidate;

        const requiredHeight = measurement.scrollHeight;
        const maximumHeight = lineHeight * MAX_QUOTE_LINES;

        if (requiredHeight > maximumHeight + 1) {
          break;
        }

        completeQuote = candidate;
      }

      // Display only complete sentences that fit within three lines.
      setDisplayQuote((previous) =>
        previous === completeQuote ? previous : completeQuote,
      );
    };

    updateQuote();

    const observer = new ResizeObserver(updateQuote);
    observer.observe(container);

    return () => observer.disconnect();
  }, [quote]);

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

      {/* Services */}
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

      {/* Rating */}
      <Box>
        <Rating
          value={5}
          readOnly
          size="small"
          aria-label="5 out of 5 stars"
          sx={{ color: "#F59E0B" }}
        />
      </Box>

      {/* Sentence-aware testimonial quote */}
      <Box
        ref={quoteContainerRef}
        sx={{
          position: "relative",
          width: "100%",
          minWidth: 0,
        }}
      >
        <Typography
          component="blockquote"
          variant="body2"
          aria-label={quote}
          data-testid="testimonial-quote"
          sx={{
            m: 0,
            lineHeight: 1.7,
            overflowWrap: "anywhere",
            minHeight: "5.1em",
          }}
        >
          {displayQuote}
        </Typography>

        {/* Hidden text measurement element */}
        <Typography
          ref={measurementRef}
          component="p"
          variant="body2"
          aria-hidden="true"
          sx={{
            position: "absolute",
            top: 0,
            left: "-100000px",
            width: "100%",
            height: "auto",
            m: 0,
            lineHeight: 1.7,
            overflowWrap: "anywhere",
            visibility: "hidden",
            pointerEvents: "none",
          }}
        >
          {quote}
        </Typography>
      </Box>

      {/* Verified result */}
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
                overflow: "hidden",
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
