import type { SvgIconComponent } from "@mui/icons-material";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

interface IconLabelProps {
  icon: SvgIconComponent;
  /** What the value is (e.g. "Teacher"); shown as a tooltip and read by screen readers. */
  label: string;
  children: ReactNode;
  /** Makes the value a link, e.g. `mailto:` or `tel:`. */
  href?: string;
}

/** An icon followed by a short value. Non-interactive unless `href` is set. */
export default function IconLabel({
  icon: Icon,
  label,
  children,
  href,
}: IconLabelProps) {
  const content = (
    <Stack direction="row" alignItems="center" spacing={1}>
      <Icon
        titleAccess={label}
        sx={{ fontSize: 18, color: "text.secondary" }}
      />
      <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
        {children}
      </Typography>
    </Stack>
  );

  return (
    <Tooltip title={label} describeChild>
      {href ? (
        <Link href={href} underline="hover">
          {content}
        </Link>
      ) : (
        content
      )}
    </Tooltip>
  );
}
