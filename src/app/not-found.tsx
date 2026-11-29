import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <main id="main" className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-3 text-center">
      <p className="text-5xl font-bold text-primary tabular-nums">404</p>
      <h1 className="text-lg font-semibold">{t.common.notFoundTitle}</h1>
      <Link href="/" className={buttonVariants()}>
        {t.common.goHome}
      </Link>
    </main>
  );
}
