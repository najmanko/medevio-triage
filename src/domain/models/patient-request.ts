export type RequestState = "ACTIVE" | "DONE";

export interface MedevioTag {
  id: string;
  name: string;
  color: string;
  colorHex: string;
  bgColorHex: string;
  icon: string | null;
  important: boolean;
}

export interface MedevioUserRef {
  id: string;
  name: string;
  surname: string;
  email?: string | null;
  phone?: string | null;
  locale?: string;
}

export interface MedevioPatient {
  id: string;
  name: string;
  surname: string;
  dob: string | null;
  email: string | null;
  phone: string | null;
  identificationNumber: string | null;
  kind: string;
  /** When provided by Medevio (e.g. FEMALE, MALE). */
  gender?: string | null;
}

export interface UserEcrf {
  id: string;
  name: string;
  sid?: string | null;
  description?: string | null;
}

export interface RequestStateLabel {
  label: string;
  value: RequestState | string;
}

export interface PatientRequestSummary {
  plain?: string | null;
  title?: string | null;
}

export interface QuestionnaireAnswer {
  label: string;
  value: string | { label: string; value: string };
}

export interface PatientRequestListItem {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  hasUnreadMessage: boolean;
  priority: number;
  priorityLabel?: string | null;
  eventType: string;
  state: RequestStateLabel;
  doneAt: string | null;
  patient: MedevioPatient;
  userECRF: UserEcrf;
  tags: MedevioTag[];
  summary?: PatientRequestSummary | null;
  patientNote?: string | null;
  userNote?: string | null;
  isInClinic?: boolean;
}

export interface PatientRequestMessage {
  id: string;
  text: string;
  createdAt: string;
  senderType: "PATIENT" | "STAFF" | "SYSTEM";
  origin: string | null;
  readAt: string | null;
  sender: MedevioUserRef | null;
  attachment: {
    id: string;
    description: string;
    contentType: string;
    url: string;
    downloadUrl: string;
  } | null;
}

export interface PatientRequestDetail extends PatientRequestListItem {
  questionnaire?: QuestionnaireAnswer[] | null;
  messages?: PatientRequestMessage[];
}

export interface PatientRequestSearchFilter {
  state?: RequestState;
  hasUnreadMessage?: boolean;
  archivationStatus?: ("NotArchived" | "Archived")[];
}

export interface PatientRequestSearchBody {
  filter?: PatientRequestSearchFilter;
  pagination?: { limit?: number; offset?: number };
  locale?: string;
}

export interface MedevioApiError {
  error: string;
  code: string;
}

export interface MedevioUserMe {
  id: string;
  name: string;
  surname: string;
  email: string | null;
  isNurse: boolean;
}

export interface MedevioClinic {
  id: string;
  name: string;
  slug?: string;
}