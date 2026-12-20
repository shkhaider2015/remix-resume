import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { SupportedLocale } from "~/assets/constants";

/**
 * Namespaces that client components translate with `useTranslation()`.
 * Everything else is translated inside route loaders and sent as plain data.
 */
export const CLIENT_NAMESPACES = ["common"] as const;

export type ClientResources = Record<string, Record<string, unknown>>;

/**
 * Reads the client namespaces for a locale from app/locales/translations so the
 * root loader can ship them to the browser. This is the only source of
 * translations on the client (there is no HTTP backend).
 */
export async function getClientResources(
  locale: SupportedLocale
): Promise<ClientResources> {
  const entries = await Promise.all(
    CLIENT_NAMESPACES.map(async (ns) => {
      const file = resolve("./app/locales/translations", locale, `${ns}.json`);
      return [ns, JSON.parse(await readFile(file, "utf-8"))] as const;
    })
  );
  return Object.fromEntries(entries);
}
