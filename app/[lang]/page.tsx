import { getDictionary } from "../../get-dictionary";
import type { Locale } from "../../i18n-config";
import { getPortfolioData } from "../../lib/content-store";
import PortfolioDesk from "./components/Desk/portfolio-desk";
import { makePortfolioPages } from "./components/Desk/portfolio-pages";
import { getDeskCopy } from "./components/Desk/desk-copy";

export default async function IndexPage({
  params,
}: {
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const [dictionary, portfolio] = await Promise.all([
    getDictionary(lang),
    getPortfolioData(),
  ]);
  const copy = portfolio.deskCopy[lang] ?? getDeskCopy(lang);
  return (
    <PortfolioDesk
      lang={lang}
      dictionary={dictionary.navbar}
      copy={copy}
      siteConfig={portfolio.site}
      chapters={makePortfolioPages(dictionary, copy, portfolio)}
    />
  );
}
