"use client";
import type { ReactNode } from "react";
import { Button, Card, ErrorState, Skeleton } from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { NotFoundPanel } from "@/components/NotFoundPanel";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { systemCopy } from "@/content/system";
import type { Locale } from "@/site";
import { useClientSettings, type Feature } from "./useFeatures";

export function FeatureGate({
  name,
  lang,
  children,
}: {
  name: Feature;
  lang: Locale;
  children: ReactNode;
}) {
  const settings = useClientSettings();
  const t = systemCopy[lang].error;

  if (settings.isPending) {
    return (
      <div className="wrap grid gap-s16 py-s40" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (settings.isError) {
    return (
      <div className="wrap py-s40">
        <Card>
          <ErrorState
            heading="h1"
            icon={<WarningCircleIcon size={40} />}
            title={t.title}
            description={t.body}
            action={
              <Button
                className={BUTTON_QUIET}
                onClick={() => void settings.refetch()}
              >
                {t.retry}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  if (settings.data?.features?.[name] !== true) {
    return <NotFoundPanel lang={lang} />;
  }

  return <>{children}</>;
}
