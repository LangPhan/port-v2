import "server-only";
import type { Locale } from "./i18n-config";
import type { DictionaryData } from "./lib/content-types";
import { getLocaleDictionary } from "./lib/content-store";

export type Dictionary = DictionaryData;

export const getDictionary = async (locale: Locale): Promise<Dictionary> =>
  getLocaleDictionary(locale);
