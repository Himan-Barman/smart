import type { Department } from "../types";

export const normalizeScopeKey = (value?: string | null): string =>
  (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");

const uniqueScopeValues = (values: string[]): string[] => {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = normalizeScopeKey(value);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const rawDepartmentAliases = (value?: string | null): string[] => {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return [];

  const aliases = [trimmed];
  const displayMatch = trimmed.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (displayMatch) {
    aliases.push(displayMatch[1].trim(), displayMatch[2].trim());
  }

  return uniqueScopeValues(aliases);
};

const departmentAliasesFor = (
  departments: Department[],
  value?: string | null,
): string[] => {
  const rawAliases = rawDepartmentAliases(value);
  const rawKeys = new Set(rawAliases.map(normalizeScopeKey));
  const matchedDepartment = departments.find((department) =>
    [department.name, department.code, department.course].some((candidate) =>
      rawKeys.has(normalizeScopeKey(candidate)),
    ),
  );

  if (!matchedDepartment) return rawAliases;
  return uniqueScopeValues([
    ...rawAliases,
    matchedDepartment.name,
    matchedDepartment.code,
    matchedDepartment.course,
  ]);
};

export const departmentsMatch = (
  departments: Department[],
  left?: string | null,
  right?: string | null,
): boolean => {
  const leftKeys = new Set(
    departmentAliasesFor(departments, left).map(normalizeScopeKey),
  );
  if (leftKeys.size === 0) return false;
  return departmentAliasesFor(departments, right).some((alias) =>
    leftKeys.has(normalizeScopeKey(alias)),
  );
};
