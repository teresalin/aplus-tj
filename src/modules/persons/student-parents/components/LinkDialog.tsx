"use client";

import AddIcon from "@mui/icons-material/Add";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import SearchIcon from "@mui/icons-material/Search";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import FormDialog from "@/components/FormDialog";
import FormSection, { fullRowSx } from "@/components/FormSection";
import { useApiMutation } from "@/hooks/use-api-mutation";
import ParentFormFields, {
  emptyParentFormValues,
  toParentPayload,
  type ParentFormValues,
} from "@/modules/persons/parents/components/ParentFormFields";
import type { PersonOption } from "@/modules/persons/student-parents";
import { matchesPerson, searchedDetails } from "../search";
import LinkFields, { type LinkValues } from "./LinkFields";

interface LinkDialogValues extends LinkValues {
  person: PersonOption | null;
  /** What is typed in the search field. */
  query: string;
  /** Set while adding a new parent instead of choosing one. */
  newParent: ParentFormValues | null;
}

interface LinkDialogProps {
  open: boolean;
  onClose: () => void;
  /** Whom the dialog adds. Only parents can be created in it. */
  adding: "parent" | "student";
  /** The student or parent whose page this is. */
  personId: string;
  options: PersonOption[];
  suggestBillingContact: boolean;
}

export default function LinkDialog({
  open,
  onClose,
  adding,
  personId,
  options,
  suggestBillingContact,
}: LinkDialogProps) {
  const mutate = useApiMutation();

  const handleLink = async (values: LinkDialogValues) => {
    const { person, newParent, relationship, billingContact } = values;
    const studentId = adding === "parent" ? personId : person?.id;
    const parent = newParent
      ? { newParent: toParentPayload(newParent) }
      : { parentId: adding === "parent" ? person?.id : personId };
    const linked = await mutate({
      method: "POST",
      url: `/api/persons/students/${studentId}/parents`,
      body: { ...parent, relationship, billingContact },
      successMessage: newParent
        ? "Parent added and linked successfully"
        : "Parent and student linked successfully",
    });
    if (linked) onClose();
  };

  return (
    <FormDialog<LinkDialogValues>
      open={open}
      title={`Link a ${adding}`}
      initialValues={{
        person: null,
        query: "",
        newParent: null,
        relationship: "",
        billingContact: suggestBillingContact,
      }}
      // Typed text that isn't a chosen person passes the browser's check.
      canSubmit={(values) => !!(values.newParent || values.person)}
      onClose={onClose}
      onSubmit={handleLink}
    >
      {(values, setValues) => {
        const change = (changes: Partial<LinkDialogValues>) =>
          setValues((prev) => ({ ...prev, ...changes }));
        const addNewParent = () =>
          change({
            person: null,
            newParent: {
              ...emptyParentFormValues,
              // A chosen parent's name isn't a failed search.
              ...(!values.person && searchedDetails(values.query)),
            },
          });
        return (
          <>
            {values.newParent ? (
              <>
                <Button
                  // The button that led here is gone, so it can't keep the focus.
                  autoFocus
                  startIcon={<SearchIcon />}
                  onClick={() => change({ newParent: null, query: "" })}
                >
                  Search parents instead
                </Button>
                <ParentFormFields
                  parent={values.newParent}
                  setFormData={(update) =>
                    setValues((prev) => ({
                      ...prev,
                      newParent:
                        typeof update === "function"
                          ? update(prev.newParent ?? emptyParentFormValues)
                          : update,
                    }))
                  }
                />
              </>
            ) : (
              <FormSection>
                <Autocomplete
                  sx={fullRowSx}
                  options={options}
                  value={values.person}
                  onChange={(_event, person) =>
                    change({ person, query: person?.name ?? "" })
                  }
                  inputValue={values.query}
                  // Edited text no longer names the chosen person. Resets are
                  // ignored, so a search stays when the field loses focus.
                  onInputChange={(_event, query, reason) => {
                    if (reason !== "reset") change({ query, person: null });
                  }}
                  getOptionLabel={(person) => person.name}
                  isOptionEqualToValue={(option, value) =>
                    option.id === value.id
                  }
                  filterOptions={(people, { inputValue }) =>
                    people.filter((person) => matchesPerson(person, inputValue))
                  }
                  // The list covers the button below it, so it has its own.
                  noOptionsText={
                    <>
                      No {adding}s found.
                      {adding === "parent" && (
                        <Button onClick={addNewParent}>Add a new parent</Button>
                      )}
                    </>
                  }
                  renderOption={(props, person) => (
                    <li {...props} key={person.id}>
                      <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                        {person.name}
                        {person.preferredName && ` (${person.preferredName})`}
                        <Typography variant="body2" color="text.secondary">
                          {[person.phone, person.email]
                            .filter(Boolean)
                            .join(" · ")}
                        </Typography>
                      </Box>
                    </li>
                  )}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      required
                      autoFocus
                      label={adding === "parent" ? "Parent" : "Student"}
                      placeholder="Name, phone number or email"
                    />
                  )}
                />
                {adding === "parent" && (
                  <Button
                    sx={{ ...fullRowSx, justifySelf: "start" }}
                    startIcon={<AddIcon />}
                    onClick={addNewParent}
                  >
                    Add a new parent
                  </Button>
                )}
              </FormSection>
            )}
            <FormSection title={values.newParent ? "Link" : undefined}>
              <LinkFields values={values} onChange={change} />
            </FormSection>
          </>
        );
      }}
    </FormDialog>
  );
}
