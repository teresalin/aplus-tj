type Item = readonly [title: string, text: string];

/** Everything a landing page says. The sample screen stays in English, like the app. */
export type LandingContent = {
  /** For search results: starts with the words that owners search for. */
  title: string;
  description: string;
  heading: string;
  lead: string;
  signIn: string;
  requestAccess: string;
  invited: string;
  sample: string;
  featuresTitle: string;
  features: readonly Item[];
  statusTitle: string;
  status: readonly (readonly [label: string, items: readonly string[]])[];
  questionsTitle: string;
  questions: readonly Item[];
};
