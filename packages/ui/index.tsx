"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { formatNumber, sar } from "./format";
type Busy = { loading?: boolean; disabled?: boolean };
const variants = {
  primary: "action-primary",
  secondary: "action-outline bg-white aria-pressed:bg-primary-soft",
  ghost: "action bg-transparent text-ink hover:bg-surface-muted",
  danger: "action bg-danger text-white active:bg-primary-pressed",
};
type Action = ComponentProps<"button"> &
  Busy & { variant?: keyof typeof variants };
export function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block size-s20 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
    />
  );
}
function ActionContent({ loading, children }: Box & { loading?: boolean }) {
  return (
    <>
      <span className={loading ? "block opacity-0" : "block"}>{children}</span>
      {loading && (
        <span
          data-spinner
          aria-hidden
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <Spinner />
        </span>
      )}
    </>
  );
}
export function Button({
  loading,
  disabled,
  children,
  variant = "primary",
  className = variants[variant],
  ...props
}: Action) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading}
      className={
        "relative rounded-control font-semibold min-h-touch min-w-touch motion-safe:transition-colors motion-safe:duration-control disabled:cursor-not-allowed disabled:bg-border disabled:text-ink-2 " +
        className
      }
    >
      <ActionContent loading={loading}>{children}</ActionContent>
    </button>
  );
}
export function IconButton({ label, ...props }: Action & { label: string }) {
  return (
    <Button
      variant="ghost"
      className="grid place-items-center hover:bg-surface-muted"
      {...props}
      aria-label={label}
    />
  );
}
export function Link({
  className = "",
  children,
  disabled,
  loading,
  ...props
}: ComponentProps<"a"> & Busy) {
  return (
    <a
      {...props}
      href={disabled || loading ? undefined : props.href}
      aria-disabled={disabled || loading}
      aria-busy={loading}
      className={
        (loading ? "relative inline-block " : "") +
        "link-target " +
        className
      }
    >
      {loading ? <ActionContent loading>{children}</ActionContent> : children}
    </a>
  );
}
export function RequiredMark({ text }: { text: string }) {
  return (
    <>
      <span className="ms-s4 text-danger" aria-hidden="true">
        *
      </span>
      <span className="sr-only"> {text}</span>
    </>
  );
}
type Field = Busy & {
  requiredText?: string;
  label: string;
  hint?: string;
  error?: string;
  id?: string;
} & (
    | { labelHidden?: false; hiddenReason?: never }
    | { labelHidden: true; hiddenReason: string }
  );
type Wiring = {
  id: string;
  disabled: boolean;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
  "aria-busy"?: boolean;
};
function frame(
  {
    label,
    labelHidden,
    hint,
    error,
    id,
    disabled,
    loading,
    requiredText,
  }: Field,
  key: string,
  render: (w: Wiring) => ReactNode,
  choice = false,
) {
  const name = id ?? key;
  const control = render({
    id: name,
    disabled: !!(disabled || loading),
    "aria-invalid": !!error,
    "aria-describedby":
      [hint && name + "-hint", error && name + "-error"]
        .filter(Boolean)
        .join(" ") || undefined,
    "aria-busy": loading,
  });
  return (
    <div className="min-w-0 grow break-words">
      <label
        htmlFor={name}
        className={
          choice
            ? "flex min-h-touch min-w-touch cursor-pointer items-center gap-s8"
            : "block"
        }
      >
        {choice && (
          <span className="grid size-touch shrink-0 place-items-center">
            {control}
          </span>
        )}
        <span
          className={
            labelHidden
              ? "sr-only"
              : choice
                ? "font-medium"
                : "mb-s8 block font-medium"
          }
        >
          {label}
          {requiredText && <RequiredMark text={requiredText} />}
        </span>
        {!choice && control}
      </label>
      {hint && (
        <p className="mt-s8" id={name + "-hint"}>
          {hint}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-s8 text-danger" id={name + "-error"}>
          {error}
        </p>
      )}
    </div>
  );
}
function split<T extends Field>({
  label,
  labelHidden,
  hiddenReason,
  requiredText,
  hint,
  error,
  loading,
  ...rest
}: T) {
  void label;
  void labelHidden;
  void hiddenReason;
  void hint;
  void error;
  void loading;
  return requiredText ? { ...rest, required: true } : rest;
}
const base =
  "block min-h-touch w-full rounded-control border border-control bg-white px-s12 text-ink placeholder:text-ink-3 disabled:bg-surface-muted disabled:text-ink-2 aria-invalid:border-danger";
type Input = Field & ComponentProps<"input">;
export function TextField(p: Input) {
  return frame(p, useId(), (w) => (
    <input {...split(p)} {...w} className={[base, p.className].filter(Boolean).join(" ")} />
  ));
}
export function PhoneField(p: Input) {
  return <TextField {...p} type="tel" autoComplete="tel" dir="ltr" />;
}
export function OtpField(p: Input) {
  return (
    <TextField
      {...p}
      inputMode="numeric"
      autoComplete="one-time-code"
      dir="ltr"
    />
  );
}
export function Textarea(p: Field & ComponentProps<"textarea">) {
  return frame(p, useId(), (w) => (
    <textarea {...split(p)} {...w} className={[base, p.className].filter(Boolean).join(" ")} />
  ));
}
export function Select(
  p: Field & ComponentProps<"select"> & { placeholder?: string },
) {
  return frame(p, useId(), (w) => (
    <select {...split(p)} {...w} className={[base, p.className].filter(Boolean).join(" ")}>
      {p.placeholder && <option value="">{p.placeholder}</option>}
      {p.children}
    </select>
  ));
}
export function CheckboxField(p: Input) {
  return frame(
    p,
    useId(),
    (w) => (
      <input
        {...split(p)}
        {...w}
        type="checkbox"
        className={
          p.role === "switch"
            ? "relative h-s24 w-s40 cursor-pointer appearance-none rounded-control bg-ink-3 checked:bg-primary before:absolute before:top-s4 before:start-s4 before:size-s16 before:rounded-full before:bg-white checked:before:start-s20 disabled:opacity-60"
            : "size-s24 cursor-pointer accent-primary disabled:cursor-not-allowed"
        }
      />
    ),
    true,
  );
}
export function Switch(p: Input) {
  return <CheckboxField {...p} role="switch" />;
}
export function RadioCard(
  p: Input & { detail?: string; trailing?: ReactNode },
) {
  const { detail, trailing, ...rest } = p;
  const key = useId();
  const name = rest.id ?? key;
  const disabled = !!(rest.disabled || rest.loading);
  const describedBy =
    [rest.hint && name + "-hint", rest.error && name + "-error"]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div className="rounded-control border border-border bg-white px-s12 py-s12 choice-row focus-within:border-primary">
      <label
        htmlFor={name}
        className="flex min-h-touch min-w-touch cursor-pointer flex-wrap items-center gap-s8"
      >
        <span className="grid size-touch shrink-0 place-items-center">
          <input
            {...split(rest)}
            id={name}
            disabled={disabled}
            aria-invalid={!!rest.error}
            aria-describedby={describedBy}
            aria-busy={rest.loading}
            type="radio"
            className="size-s24 cursor-pointer accent-primary disabled:cursor-not-allowed"
          />
        </span>
        <span className="min-w-0 flex-1 basis-s112 break-words">
          <span className="block font-medium text-ink">{rest.label}</span>
          {detail && (
            <span className="mt-s2 block text-web-sm text-ink-2">{detail}</span>
          )}
        </span>
        {trailing && (
          <span className="ms-auto max-w-full font-medium text-ink">
            {trailing}
          </span>
        )}
      </label>
      {rest.hint && (
        <p className="mt-s8" id={name + "-hint"}>
          {rest.hint}
        </p>
      )}
      {rest.error && (
        <p role="alert" className="mt-s8 text-danger" id={name + "-error"}>
          {rest.error}
        </p>
      )}
    </div>
  );
}
export function RadioGroup(p: Field & { children: ReactNode }) {
  const id = useId();
  return (
    <fieldset
      disabled={p.disabled || p.loading}
      aria-busy={p.loading}
      aria-invalid={!!p.error}
      aria-describedby={id}
    >
      <legend className={p.labelHidden ? "sr-only" : "mb-s8"}>{p.label}</legend>
      {p.children}
      <div id={id}>
        {p.hint}
        {p.error && <p role="alert">{p.error}</p>}
      </div>
    </fieldset>
  );
}
export function QuantityStepper(
  p: Field & {
    value: number;
    onChange: (v: number) => void;
    minus: string;
    plus: string;
    min?: number;
    max?: number;
  },
) {
  const id = useId();
  const name = p.id ?? id;
  const disabled = p.loading || p.disabled;
  const min = p.min ?? 0;
  const max = p.max;
  const clamp = (n: number) =>
    Math.max(min, max !== undefined ? Math.min(max, n) : n);
  return (
    <div>
      <label
        id={name + "-label"}
        htmlFor={name}
        className={p.labelHidden ? "sr-only" : "mb-s8 block font-medium"}
      >
        {p.label}
      </label>
      <div className="inline-flex items-center rounded-control border border-border-strong bg-white">
        <IconButton
          label={p.minus}
          disabled={disabled || p.value <= min}
          onClick={() => p.onChange(clamp(p.value - 1))}
        >
          −
        </IconButton>
        <input
          id={name}
          aria-labelledby={name + "-label"}
          disabled={disabled}
          aria-busy={p.loading}
          aria-invalid={!!p.error}
          aria-describedby={p.hint || p.error ? name + "-help" : undefined}
          className="block min-h-touch w-touch shrink-0 border-0 bg-white px-s4 text-center text-ink disabled:opacity-60 aria-invalid:border-danger"
          type="number"
          min={min}
          max={max}
          lang="en"
          dir="ltr"
          value={formatNumber(p.value)}
          onChange={(e) =>
            p.onChange(clamp(Math.trunc(Number(e.target.value))))
          }
        />
        <IconButton
          label={p.plus}
          disabled={disabled || (max !== undefined && p.value >= max)}
          onClick={() => p.onChange(clamp(p.value + 1))}
        >
          +
        </IconButton>
      </div>
      <div className="mt-s8" id={name + "-help"}>
        {p.hint}
        {p.error && (
          <p className="text-danger" role="alert">
            {p.error}
          </p>
        )}
      </div>
    </div>
  );
}
type Box = { children: ReactNode };
export function Card({ children }: Box) {
  return (
    <div className="rounded-card border border-border bg-white p-s16">
      {children}
    </div>
  );
}
export type BadgeTone = "neutral" | "info" | "warning" | "success" | "danger";
const badgeTones: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink",
  info: "border border-info/30 bg-surface-muted text-info",
  warning: "border border-warning/30 bg-surface-muted text-warning",
  success: "border border-success/30 bg-surface-muted text-success",
  danger: "border border-danger/30 bg-primary-soft text-danger",
};
export function Badge({
  children,
  tone = "neutral",
}: Box & { tone?: BadgeTone }) {
  return (
    <span
      className={`inline-block rounded-badge px-s12 py-s4 text-web-sm font-semibold ${badgeTones[tone]}`}
    >
      {children}
    </span>
  );
}
export function Toast({ children }: Box) {
  return (
    <div role="status" className="rounded-card bg-primary p-s12 text-white">
      {children}
    </div>
  );
}
type Feedback = {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  heading?: "h1" | "h2" | "h3";
};
function FeedbackPanel({
  icon,
  title,
  description,
  action,
  heading: Heading = "h3",
  error,
}: Feedback & { error?: boolean }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-s12 py-s24 text-center">
      <span aria-hidden className={error ? "text-danger" : "text-ink"}>
        {icon}
      </span>
      <div role={error ? "alert" : "status"}>
        <Heading className="display text-web-2xl text-ink">{title}</Heading>
        <p className="mt-s8 text-ink-2">{description}</p>
      </div>
      {action}
    </div>
  );
}
export function EmptyState(props: Feedback) {
  return <FeedbackPanel {...props} />;
}
export function ErrorState(props: Feedback) {
  return <FeedbackPanel {...props} error />;
}
export function Skeleton() {
  return (
    <div
      aria-hidden
      className="h-touch rounded-card bg-surface-muted motion-safe:animate-pulse"
    />
  );
}
export function PriceTag({
  halalas,
  lang,
}: {
  halalas: number;
  lang: "ar" | "en";
}) {
  return (
    <bdi dir={lang === "ar" ? "rtl" : "ltr"} className="whitespace-nowrap">
      {sar(halalas, lang)}{" "}
    </bdi>
  );
}
export function StickyActionBar({ children }: Box) {
  return (
    <div className="sticky bottom-0 z-20 border-t border-border bg-white p-s12 shadow-bar">
      {children}
    </div>
  );
}
export type TimelineStep = {
  title: string;
  time?: string;
  state?: "done" | "current" | "upcoming" | "error";
};
export function StatusTimeline({
  steps,
  current,
}: {
  steps: (string | TimelineStep)[];
  current: number;
}) {
  return (
    <ol className="grid gap-s12 border-s-2 border-border ps-s16">
      {steps.map((raw, i) => {
        const step: TimelineStep =
          typeof raw === "string" ? { title: raw } : raw;
        const state =
          step.state ??
          (i < current ? "done" : i === current ? "current" : "upcoming");
        return (
          <li
            key={`${step.title}-${i}`}
            className="relative flex items-start justify-between gap-s12"
            aria-current={state === "current" ? "step" : undefined}
          >
            <span
              aria-hidden
              className={`mt-s4 inline-block size-s12 shrink-0 rounded-full border-2 ${
                state === "done"
                  ? "border-primary bg-primary"
                  : state === "current"
                    ? "border-primary bg-white ring-2 ring-primary/30"
                    : state === "error"
                      ? "border-danger bg-danger"
                      : "border-border-strong bg-white"
              }`}
            />
            <div className="min-w-0 flex-1">
              <p
                className={`text-web-sm ${
                  state === "done"
                    ? "font-semibold text-ink"
                    : state === "current"
                      ? "font-bold text-primary"
                      : state === "error"
                        ? "font-bold text-danger"
                        : "text-ink-2"
                }`}
              >
                {step.title}
              </p>
              {step.time && (
                <p className="mt-s4 text-web-xs text-ink-2">{step.time}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
type Modal = Box &
  Busy & {
    label: string;
    close: string;
    sheet?: boolean;
    onDismiss?: () => void;
  };
export function Dialog({
  children,
  label,
  close,
  sheet,
  onDismiss,
  ...props
}: Modal) {
  const ref = useRef<HTMLDialogElement>(null);
  const controlled = !!onDismiss;
  useEffect(() => {
    if (controlled) ref.current?.showModal();
  }, [controlled]);
  return (
    <>
      {!controlled && (
        <Button {...props} onClick={() => ref.current?.showModal()}>
          {label}
        </Button>
      )}
      <dialog
        onClose={onDismiss}
        aria-label={label}
        ref={ref}
        className={
          sheet
            ? "mb-0 w-full max-w-md rounded-t-card bg-white p-s24 text-ink backdrop:bg-ink/60"
            : "w-4/5 max-w-md rounded-card bg-white p-s24 text-ink backdrop:bg-ink/60"
        }
      >
        <h2 className="display text-web-2xl text-ink">{label}</h2>
        <div className="my-s16">{children}</div>
        <Button onClick={() => ref.current?.close()}>{close}</Button>
      </dialog>
    </>
  );
}
export function Sheet(p: Modal) {
  return <Dialog {...p} sheet />;
}
export function Tabs({
  items,
  label,
  disabled,
  loading,
}: Busy & { label: string; items: { name: string; content: ReactNode }[] }) {
  const [index, set] = useState(0);
  const id = useId();
  return (
    <>
      <div role="tablist" className="flex flex-wrap" aria-label={label}>
        {items.map(({ name }, i) => (
          <Button
            role="tab"
            key={name}
            disabled={disabled}
            loading={loading}
            id={id + i}
            aria-selected={i === index}
            tabIndex={i === index ? 0 : -1}
            aria-controls={id + "panel"}
            className="rounded-control px-s12 aria-selected:bg-primary-soft aria-selected:text-primary aria-selected:font-bold"
            onClick={() => set(i)}
            onKeyDown={(e) => {
              if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
                e.preventDefault();
                const next =
                  e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? items.length - 1
                      : (i +
                          items.length +
                          ((e.key === "ArrowRight") !==
                          e.currentTarget.matches(":dir(rtl)")
                            ? 1
                            : -1)) %
                        items.length;
                set(next);
                document.getElementById(id + next)?.focus();
              }
            }}
          >
            {name}
          </Button>
        ))}
      </div>
      {items.length > 0 && (
        <div
          role="tabpanel"
          tabIndex={0}
          id={id + "panel"}
          aria-labelledby={id + index}
        >
          {items[index].content}
        </div>
      )}
    </>
  );
}

export function MenuDrawer({
  label,
  close,
  children,
}: {
  label: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      document.body.style.overflow = old;
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll:true});
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={close}
      className="store-drawer m-0 h-dvh max-h-full w-full max-w-full overscroll-contain bg-white px-s16 pb-s16 text-ink"
    >
      {children}
    </dialog>
  );
}
