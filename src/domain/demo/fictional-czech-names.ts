const FIRST_NAMES = [
  "Jan",
  "Marie",
  "Petr",
  "Jana",
  "Tomáš",
  "Eva",
  "Lucie",
  "Martin",
  "Kateřina",
  "David",
] as const;

const SURNAMES = [
  "Novák",
  "Nováková",
  "Svoboda",
  "Svobodová",
  "Dvořák",
  "Dvořáková",
  "Malý",
  "Malá",
  "Horák",
  "Horáková",
] as const;

export function randomFictionalCzechName(): {
  firstName: string;
  surname: string;
} {
  const firstName =
    FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)] ?? "Jan";
  const surname =
    SURNAMES[Math.floor(Math.random() * SURNAMES.length)] ?? "Novák";
  return { firstName, surname };
}