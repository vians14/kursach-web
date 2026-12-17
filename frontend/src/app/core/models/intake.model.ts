export interface Intake {
  id: number;
  medicineId: number | null;
  medicineName: string | null;
  takenAt: string;
  dose: string;
  note: string;
}

export interface IntakePayload {
  medicineId: number;
  takenAt: string;
  dose: string;
  note: string;
}