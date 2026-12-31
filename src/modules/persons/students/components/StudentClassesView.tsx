"use client";

import { useState } from "react";
import { Box, Button, Stack } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SchoolIcon from "@mui/icons-material/SchoolOutlined";

import EmptyState from "@/components/EmptyState";
import Section, { DetailList } from "@/components/Section";
import { useSnackbar } from "@/components/feedback/SnackbarProvider";
import { formatDate } from "@/lib/dates";
import type { ClassOption } from "@/modules/classes";
import type { StudentEnrollment } from "@/modules/persons/students";
import ClassEnrollmentDialog from "./ClassEnrollmentDialog";

interface Props {
  enrollments: StudentEnrollment[];
  classes: ClassOption[];
}

export default function StudentClassesView({ enrollments, classes }: Props) {
  const notify = useSnackbar();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // TODO implement enrolling in and unenrolling from classes
  const notImplemented = () =>
    notify("Changing class enrollment is not available yet.", "info");

  return (
    <>
      <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setIsDialogOpen(true)}
        >
          Enroll in class
        </Button>
      </Box>
      {enrollments.length === 0 ? (
        <EmptyState icon={<SchoolIcon />} title="Not enrolled in any classes" />
      ) : (
        <Stack spacing={2}>
          {enrollments.map((enrollment) => (
            <Section
              key={enrollment.id}
              title={enrollment.class.name}
              action={
                <Button color="warning" onClick={notImplemented}>
                  Unenroll
                </Button>
              }
            >
              <DetailList
                items={[
                  { label: "Started", value: formatDate(enrollment.startDate) },
                  { label: "Ended", value: formatDate(enrollment.endDate) },
                ]}
              />
            </Section>
          ))}
        </Stack>
      )}
      <ClassEnrollmentDialog
        open={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSubmit={async () => {
          notImplemented();
          setIsDialogOpen(false);
        }}
        classes={classes}
      />
    </>
  );
}
