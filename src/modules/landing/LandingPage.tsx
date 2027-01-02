import AssignmentIcon from "@mui/icons-material/AssignmentOutlined";
import BadgeIcon from "@mui/icons-material/BadgeOutlined";
import CalendarIcon from "@mui/icons-material/CalendarMonthOutlined";
import ContactsIcon from "@mui/icons-material/ContactsOutlined";
import EventSeatIcon from "@mui/icons-material/EventSeatOutlined";
import HowToRegIcon from "@mui/icons-material/HowToRegOutlined";
import LanguageIcon from "@mui/icons-material/Language";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { LANGUAGES, landingOf, landingPath, type Language } from "./languages";
import SampleAttendance from "./SampleAttendance";
import { structuredData } from "./seo";

/** In the order of `features` in the texts. */
const FEATURE_ICONS = [
  HowToRegIcon,
  CalendarIcon,
  EventSeatIcon,
  ContactsIcon,
  AssignmentIcon,
  BadgeIcon,
];

const headingSx = {
  fontSize: { xs: "1.625rem", md: "2rem" },
  lineHeight: 1.25,
  letterSpacing: "-0.01em",
  textWrap: "balance",
} as const;

/** The public page that introduces A Plus to school owners, in one language. */
export default function LandingPage({ language }: { language: Language }) {
  const { content: t, font, name } = landingOf(language);
  const email = process.env.CONTACT_EMAIL;

  const actions = (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
      {email && (
        <Button
          size="large"
          variant="contained"
          color="secondary"
          href={`mailto:${email}?subject=A%20Plus`}
        >
          {t.requestAccess}
        </Button>
      )}
      {/* Visitors who aren't signed in are sent to the sign-in page. */}
      <Button
        size="large"
        variant={email ? "outlined" : "contained"}
        color={email ? "inherit" : "secondary"}
        href="/dashboard"
      >
        {t.signIn}
      </Button>
    </Box>
  );

  return (
    <Box
      lang={language}
      sx={{
        display: "grid",
        gap: { xs: 7, md: 11 },
        pb: 4,
        // Korean breaks lines between words, not inside them.
        wordBreak: language === "ko" ? "keep-all" : undefined,
        ...(font && {
          "& .MuiTypography-root, & .MuiButton-root, & summary, & li": {
            fontFamily: `"Plus Jakarta Sans Variable", ${font}, sans-serif`,
          },
        }),
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData(language)).replace(
            /</g,
            "\\u003c",
          ),
        }}
      />

      <Box
        component="section"
        sx={{
          display: "grid",
          gridTemplateColumns: { md: "minmax(0, 1fr) minmax(0, 1fr)" },
          gap: { xs: 9, md: 6 },
          alignItems: "center",
          px: { xs: 2.5, sm: 5, md: 7 },
          pt: { xs: 5, md: 11 },
          pb: { xs: 3, md: 9 },
          borderRadius: "24px",
          bgcolor: "#0b4f49",
          color: "#fff",
        }}
      >
        <Box>
          <Button
            href="#languages"
            color="inherit"
            size="small"
            startIcon={<LanguageIcon />}
            aria-label={`${name}, Languages`}
            sx={{ ml: -2, mb: 1 }}
          >
            {name}
          </Button>
          <Typography
            variant="h1"
            sx={{
              fontSize: { xs: "2.125rem", md: "3.125rem" },
              lineHeight: 1.18,
              // Chinese and Japanese break after the comma, not inside a word.
              wordBreak: "keep-all",
              overflowWrap: "anywhere",
              textWrap: "balance",
            }}
          >
            {t.heading}
          </Typography>
          <Typography sx={{ mt: 2.5, mb: 4, fontSize: "1.125rem" }}>
            {t.lead}
          </Typography>
          {actions}
          <Typography variant="body2" sx={{ mt: 2 }}>
            {t.invited}
          </Typography>
        </Box>
        <Box component="figure" sx={{ m: 0, minWidth: 0 }}>
          <SampleAttendance />
          <Typography
            component="figcaption"
            variant="body2"
            sx={{ mt: 1.5, textAlign: "center" }}
          >
            {t.sample}
          </Typography>
        </Box>
      </Box>

      <Box component="section">
        <Typography variant="h2" sx={headingSx}>
          {t.featuresTitle}
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { sm: "1fr 1fr", md: "repeat(3, 1fr)" },
            columnGap: 5,
            rowGap: 4.5,
            mt: 4,
          }}
        >
          {t.features.map(([title, text], index) => {
            const Icon = FEATURE_ICONS[index];
            return (
              <Box key={title}>
                <Icon color="primary" sx={{ fontSize: 32 }} />
                <Typography
                  component="h3"
                  sx={{ mt: 1, fontSize: "1.125rem", fontWeight: 700 }}
                >
                  {title}
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  {text}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>

      <Box
        component="section"
        sx={{
          px: { xs: 2.5, sm: 5, md: 7 },
          py: { xs: 4, md: 6 },
          borderRadius: "24px",
          bgcolor: "#ffd9a8",
          color: "#33200f",
        }}
      >
        <Typography variant="h2" sx={headingSx}>
          {t.statusTitle}
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { sm: "repeat(3, 1fr)" },
            gap: 4,
            mt: 3,
          }}
        >
          {t.status.map(([label, items]) => (
            <Box key={label}>
              <Typography
                component="h3"
                sx={{ fontSize: "1.125rem", fontWeight: 700 }}
              >
                {label}
              </Typography>
              <Box
                component="ul"
                sx={{ m: 0, mt: 1, pl: 2.5, lineHeight: 1.9 }}
              >
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      <Box
        component="section"
        sx={{
          display: "grid",
          gridTemplateColumns: { md: "minmax(0, 1fr) minmax(0, 2fr)" },
          gap: { xs: 2, md: 6 },
        }}
      >
        <Typography variant="h2" sx={headingSx}>
          {t.questionsTitle}
        </Typography>
        <Box>
          {t.questions.map(([question, answer]) => (
            <Box
              component="details"
              key={question}
              sx={{ borderBottom: 1, borderColor: "divider" }}
            >
              <Box
                component="summary"
                sx={{ py: 1.75, fontWeight: 700, cursor: "pointer" }}
              >
                {question}
              </Box>
              <Typography color="text.secondary" sx={{ pb: 2.25 }}>
                {answer}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Ordinary links, so that the whole page loads in the new language. */}
      <Box
        component="nav"
        id="languages"
        aria-label="Languages"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          columnGap: 3,
          pt: 3,
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        {LANGUAGES.map((code) => (
          <Box
            component="a"
            key={code}
            href={landingPath(code)}
            lang={code}
            hrefLang={code}
            aria-current={code === language ? "page" : undefined}
            sx={{
              py: 1.25,
              color: "text.secondary",
              "&:hover": { textDecoration: "underline" },
              "&[aria-current]": { color: "text.primary", fontWeight: 700 },
            }}
          >
            {landingOf(code).name}
          </Box>
        ))}
      </Box>
    </Box>
  );
}
