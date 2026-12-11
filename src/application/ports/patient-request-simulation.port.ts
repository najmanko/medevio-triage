import type { SimulatePatientRequestInput } from "@/domain/demo/simulate-patient-request-schema";
import type { PatientRequestDetail } from "@/domain/models/patient-request";

export interface PatientRequestSimulationPort {
  createSimulatedPatientRequest(
    input: SimulatePatientRequestInput,
  ): Promise<PatientRequestDetail>;
}