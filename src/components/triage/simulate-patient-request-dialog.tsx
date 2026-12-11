"use client";

import { FlaskConical, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  SIMULATE_REQUEST_TYPE_LABELS_CS,
  type SimulatePatientRequestInput,
  type SimulateRequestType,
} from "@/domain/demo/simulate-patient-request-schema";
import type { SimulatePatientRequestResult } from "@/application/use-cases/simulate-patient-request.use-case";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { randomFictionalCzechName } from "@/domain/demo/fictional-czech-names";

const EXAMPLE_CHIPS: {
  label: string;
  patch: Partial<SimulatePatientRequestInput>;
}[] = [
  {
    label: "Horečka u dítěte",
    patch: {
      requestType: "acute",
      isChild: true,
      ageYears: 5,
      patientFirstName: "Marie",
      patientSurname: "Svobodová",
      message:
        "Dobrý den, máme doma horečku u pětiletého syna (39 °C, bolest krku). Máme čekat na pohotovost?",
    },
  },
  {
    label: "Bolest na hrudi",
    patch: {
      requestType: "acute",
      isChild: false,
      ageYears: 58,
      patientFirstName: "Petr",
      patientSurname: "Horák",
      message:
        "Od rána mě trápí tlak na hrudi a dušnost při chůzi do schodů. Co mám dělat?",
    },
  },
  {
    label: "Recept Euthyrox",
    patch: {
      requestType: "prescription",
      isChild: false,
      patientFirstName: "Jana",
      patientSurname: "Nováková",
      message:
        "Prosím o e-recept na Euthyrox 75 µg — došly mi tablety. Děkuji.",
    },
  },
];

function defaultForm(): SimulatePatientRequestInput {
  const { firstName, surname } = randomFictionalCzechName();
  return {
    patientFirstName: firstName,
    patientSurname: surname,
    isChild: false,
    ageYears: 42,
    requestType: "acute",
    message: "",
  };
}

type SimulatePatientRequestDialogProps = {
  disabled?: boolean;
  onSimulated: (result: SimulatePatientRequestResult) => void;
};

export function SimulatePatientRequestDialog({
  disabled,
  onSimulated,
}: SimulatePatientRequestDialogProps) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<SimulatePatientRequestInput>(defaultForm);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const rerollName = useCallback(() => {
    const { firstName, surname } = randomFictionalCzechName();
    setForm((prev) => ({
      ...prev,
      patientFirstName: firstName,
      patientSurname: surname,
    }));
  }, []);

  useEffect(() => {
    if (open) {
      setForm(defaultForm());
      setError(null);
    }
  }, [open]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/requests/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as
        | SimulatePatientRequestResult
        | { error?: string };
      if (!res.ok) {
        throw new Error(
          "error" in data && data.error
            ? data.error
            : "Simulaci se nepodařilo vytvořit",
        );
      }
      onSimulated(data as SimulatePatientRequestResult);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chyba");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        disabled={disabled}
        render={
          <Button size="sm" variant="outline" className="gap-1.5" />
        }
      >
        <FlaskConical className="size-4" />
        Simulovat požadavek pacienta
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">Simulovat požadavek pacienta</DialogTitle>
          <DialogDescription>
            Pouze fiktivní testovací data — nikdy nezadávejte údaje skutečných
            pacientů.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_CHIPS.map((chip) => (
              <Button
                key={chip.label}
                type="button"
                variant="secondary"
                size="sm"
                className="h-auto py-1 text-xs"
                onClick={() => setForm((prev) => ({ ...prev, ...chip.patch }))}
              >
                {chip.label}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="sim-first">Křestní jméno</Label>
              <Input
                id="sim-first"
                value={form.patientFirstName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, patientFirstName: e.target.value }))
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sim-last">Příjmení</Label>
              <Input
                id="sim-last"
                value={form.patientSurname}
                onChange={(e) =>
                  setForm((p) => ({ ...p, patientSurname: e.target.value }))
                }
                required
              />
            </div>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={rerollName}>
            Náhodné fiktivní jméno
          </Button>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.isChild}
                onCheckedChange={(v) =>
                  setForm((p) => ({ ...p, isChild: v === true }))
                }
              />
              Dítě
            </label>
            <div className="space-y-2">
              <Label htmlFor="sim-age">Věk (volitelně)</Label>
              <Input
                id="sim-age"
                type="number"
                min={0}
                max={120}
                className="w-24"
                value={form.ageYears ?? ""}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    ageYears:
                      e.target.value === ""
                        ? undefined
                        : Number.parseInt(e.target.value, 10),
                  }))
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sim-type">Typ požadavku</Label>
            <select
              id="sim-type"
              className="h-10 w-full rounded-[var(--medevio-radius-input)] border-2 border-input bg-card px-3 text-sm"
              value={form.requestType}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  requestType: e.target.value as SimulateRequestType,
                }))
              }
            >
              {(
                Object.entries(SIMULATE_REQUEST_TYPE_LABELS_CS) as [
                  SimulateRequestType,
                  string,
                ][]
              ).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sim-msg">Zpráva od pacienta</Label>
            <Textarea
              id="sim-msg"
              rows={5}
              maxLength={2000}
              value={form.message}
              onChange={(e) =>
                setForm((p) => ({ ...p, message: e.target.value }))
              }
              placeholder="Text, který by pacient napsal v Medeviu…"
              required
            />
            <p className="text-xs text-muted-foreground">
              {form.message.length}/2000 znaků
            </p>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="submit" disabled={loading} className="gap-2">
              {loading && <Loader2 className="size-4 animate-spin" />}
              Vytvořit simulaci
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}