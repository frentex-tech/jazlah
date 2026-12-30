"use client";
import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { formatNumber, sar } from "./format";
type Busy = { loading?: boolean; disabled?: boolean };
const variants = {
  primary: "action-primary",
  secondary: "action-outline bg-surface aria-pressed:bg-primary-soft",
  ghost: "action bg-transparent text-ink hover:bg-surface-muted",
  danger: "action bg-danger text-white active:bg-primary-pressed",
  text: "text-ink underline disabled:no-underline",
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
        "relative rounded-control font-semibold min-h-touch min-w-touch motion-safe:transition-colors motion-safe:duration-control disabled:cursor-not-allowed disabled:text-ink-2 " +
        (variant === "text" ? "" : "disabled:bg-border ") +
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
      className="grid place-items-center rounded-control hover:bg-surface-muted"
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
        (loading ? "relative inline-block " : "") + "link-target " + className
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
  /** "beside": the control sits after its label, so clicks inside it stay its own. */
  place: boolean | "beside" = false,
) {
  const choice = place === true;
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
            labelHidden ? "sr-only" : choice ? "font-medium" : "field-label"
          }
        >
          {label}
          {requiredText && <RequiredMark text={requiredText} />}
        </span>
        {!place && control}
      </label>
      {place === "beside" && control}
      {hint && (
        <p className="field-hint" id={name + "-hint"}>
          {hint}
        </p>
      )}
      {error && <FieldError id={name + "-error"}>{error}</FieldError>}
    </div>
  );
}
function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p role="alert" className="field-error" id={id}>
      <span
        aria-hidden
        className="error-mark mt-s4 grid size-s16 shrink-0 place-items-center rounded-full bg-danger text-web-xs font-bold leading-none text-white"
      />
      <span>{children}</span>
    </p>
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
const base = "field";
type Input = Field & ComponentProps<"input">;
export function TextField(p: Input) {
  return frame(p, useId(), (w) => (
    <input
      {...split(p)}
      {...w}
      className={[base, p.className].filter(Boolean).join(" ")}
    />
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
    <textarea
      {...split(p)}
      {...w}
      className={[base, p.className].filter(Boolean).join(" ")}
    />
  ));
}
type Choice = { value: string; label: string };
function choices(nodes: ReactNode): Choice[] {
  return Children.toArray(nodes).flatMap((node) => {
    if (!isValidElement<{ value?: string; children?: ReactNode }>(node))
      return [];
    const { value, children } = node.props;
    if (node.type === Fragment) return choices(children);
    const label = Children.toArray(children).join("");
    return [{ value: value ?? label, label }];
  });
}
/**
 * A drawn dropdown. The hidden native select keeps the value, so forms, refs and
 * onChange work as they do on a plain <select>; visitors only meet our own list.
 */
export function Select(
  p: Field &
    ComponentProps<"select"> & { placeholder?: string; icon?: ReactNode },
) {
  const key = useId();
  const name = p.id ?? key;
  const { ref, placeholder, icon, className, children, ...rest } = split(p);
  const native = useRef<HTMLSelectElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const [own, setOwn] = useState(String(p.defaultValue ?? ""));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const items = [
    ...(placeholder ? [{ value: "", label: placeholder }] : []),
    ...choices(children),
  ];
  const value = p.value === undefined ? own : String(p.value);
  const at = Math.max(
    0,
    items.findIndex((o) => o.value === value),
  );
  // A form reset writes to the native select without an event.
  useEffect(() => {
    if (native.current && native.current.value !== own)
      setOwn(native.current.value);
  });
  useEffect(() => {
    const el = list.current;
    if (!open || !el) return;
    function place() {
      const box = button.current?.getBoundingClientRect();
      if (!box || !el) return;
      const below = innerHeight - box.bottom - 16;
      const above = box.top - 16;
      const up = below < Math.min(el.scrollHeight, 240) && above > below;
      el.style.width = box.width + "px";
      el.style.left = box.left + "px";
      el.style.maxHeight = Math.min(320, up ? above : below) + "px";
      el.style.top = up ? "auto" : box.bottom + 6 + "px";
      el.style.bottom = up ? innerHeight - box.top + 6 + "px" : "auto";
    }
    el.showPopover();
    place();
    addEventListener("scroll", place, true);
    addEventListener("resize", place);
    return () => {
      removeEventListener("scroll", place, true);
      removeEventListener("resize", place);
      if (el.isConnected) el.hidePopover();
    };
  }, [open]);
  useEffect(() => {
    if (open)
      list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);
  function show() {
    setActive(at);
    setOpen(true);
  }
  function pick(i: number) {
    setOpen(false);
    const el = native.current;
    if (!el || !items[i] || items[i].value === value) return;
    el.value = items[i].value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function onKeyDown(e: KeyboardEvent) {
    const last = items.length - 1;
    const to = {
      ArrowDown: Math.min(last, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: last,
    }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      if (open) setActive(to);
      else show();
    } else if (e.key === "Escape" && open) {
      // Close the list only, not the dialog around it.
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (open) pick(active);
      else show();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const t = typed.current;
      t.text = (e.timeStamp - t.at < 600 ? t.text : "") + e.key.toLowerCase();
      t.at = e.timeStamp;
      const hit = items.findIndex((o) =>
        o.label.toLowerCase().startsWith(t.text),
      );
      if (!open) show();
      if (hit >= 0) setActive(hit);
    }
  }
  return frame(
    p,
    key,
    ({ id, disabled, ...state }) => (
      <div className="field-wrap">
        <select
          {...rest}
          ref={(el) => {
            native.current = el;
            if (typeof ref === "function") ref(el);
            else if (ref) ref.current = el;
          }}
          id={undefined}
          disabled={disabled}
          aria-hidden
          tabIndex={-1}
          className="sr-only"
          onFocus={() => button.current?.focus()}
          onChange={(e) => {
            setOwn(e.target.value);
            p.onChange?.(e);
          }}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {children}
        </select>
        <button
          {...state}
          ref={button}
          type="button"
          id={id}
          disabled={disabled}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={name + "-list"}
          aria-required={!!p.requiredText || undefined}
          aria-activedescendant={open ? name + "-" + active : undefined}
          className={[base, "select-button", className]
            .filter(Boolean)
            .join(" ")}
          onClick={(e) => {
            e.currentTarget.focus();
            if (open) setOpen(false);
            else show();
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
        >
          {icon}
          <span
            className={`min-w-0 flex-1 truncate ${placeholder && !value ? "text-ink-3" : ""}`}
          >
            {items[at]?.label}
          </span>
        </button>
        <Chevron />
        <ul
          ref={list}
          popover="manual"
          role="listbox"
          id={name + "-list"}
          aria-label={p.label}
          className="select-list"
          onPointerDown={(e) => e.preventDefault()}
        >
          {items.map((o, i) => (
            <li
              key={o.value}
              id={name + "-" + i}
              role="option"
              aria-selected={i === at}
              data-active={i === active}
              className="select-option"
              onPointerMove={() => setActive(i)}
              onClick={() => pick(i)}
            >
              <span className="min-w-0 break-words">{o.label}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
    "beside",
  );
}
function Chevron() {
  return (
    <span aria-hidden className="field-icon grid size-s20 place-items-center">
      <span className="block size-s8 -translate-y-px rotate-45 border-b-2 border-e-2 rtl:-rotate-45 border-current" />
    </span>
  );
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
        className={p.role === "switch" ? "switch" : "check"}
      />
    ),
    true,
  );
}
export function Switch(p: Input) {
  return <CheckboxField {...p} role="switch" />;
}
export function RadioCard(
  p: Input & { detail?: string; trailing?: ReactNode; tile?: boolean },
) {
  const { detail, trailing, tile, ...rest } = p;
  const key = useId();
  const name = rest.id ?? key;
  const disabled = !!(rest.disabled || rest.loading);
  const describedBy =
    [rest.hint && name + "-hint", rest.error && name + "-error"]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div className={"choice-row rounded-control border border-border bg-surface " + (tile ? "choice-tile" : "py-s12 pe-s16 ps-s4")}>
      <label
        htmlFor={name}
        className={tile ? "choice-tile-label" : "flex min-h-touch min-w-touch cursor-pointer flex-wrap items-center gap-s8"}
      >
        <span className={tile ? "absolute end-s12 top-s12" : "grid size-touch shrink-0 place-items-center"}>
          <input
            {...split(rest)}
            id={name}
            disabled={disabled}
            aria-invalid={!!rest.error}
            aria-describedby={describedBy}
            aria-busy={rest.loading}
            type="radio"
            className="radio"
          />
        </span>
        <span className={tile ? "min-w-0 break-words pe-s36" : "min-w-0 flex-1 basis-s112 break-words"}>
          <span className="block font-medium text-ink">{rest.label}</span>
          {detail && (
            <span className="mt-s2 block text-web-sm text-ink-2">{detail}</span>
          )}
        </span>
        {trailing && (
          <span className={tile ? "mt-auto max-w-full font-bold text-ink" : "ms-auto max-w-full font-medium text-ink"}>
            {trailing}
          </span>
        )}
      </label>
      {rest.hint && (
        <p className="mt-s8" id={name + "-hint"}>
          {rest.hint}
        </p>
      )}
      {rest.error && <FieldError id={name + "-error"}>{rest.error}</FieldError>}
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
      <div id={id} className="mt-s12 empty:hidden">
        {p.hint && <p className="text-web-sm text-ink-2">{p.hint}</p>}
        {p.error && (
          <p role="alert" className="field-error">
            {p.error}
          </p>
        )}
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
      <div className="stepper inline-flex items-center rounded-control border border-border-strong bg-surface">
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
          className="block min-h-touch w-s40 shrink-0 border-0 bg-transparent px-s4 font-bold text-center text-ink disabled:opacity-60 aria-invalid:border-danger"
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
      <div className="mt-s8 empty:hidden" id={name + "-help"}>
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
    <div className="rounded-card border border-border bg-surface p-s16 md:p-s24">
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
    <div
      role="status"
      className="inverse flex min-h-s56 items-center gap-s12 rounded-image bg-primary-deep px-s16 py-s12 font-medium text-white shadow-pop"
    >
      <span
        aria-hidden
        className="toast-tick grid size-s28 shrink-0 place-items-center rounded-full bg-gold-bright text-primary-deep"
      />
      <div className="min-w-0 flex-1">{children}</div>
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
      className="shimmer h-touch rounded-card bg-surface-muted"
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
    <div className="sticky bottom-0 z-20 border-t border-border bg-surface p-s12 shadow-bar">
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
    <ol className="grid">
      {steps.map((raw, i) => {
        const step: TimelineStep =
          typeof raw === "string" ? { title: raw } : raw;
        const state =
          step.state ??
          (i < current ? "done" : i === current ? "current" : "upcoming");
        const last = i === steps.length - 1;
        return (
          <li
            key={`${step.title}-${i}`}
            className="flex gap-s12"
            aria-current={state === "current" ? "step" : undefined}
          >
            <span aria-hidden className="flex flex-col items-center">
              <span
                className={`mt-s4 size-s12 shrink-0 rounded-full border-2 ${
                  state === "done"
                    ? "border-primary bg-primary"
                    : state === "current"
                      ? "border-primary bg-surface ring-2 ring-primary/30"
                      : state === "error"
                        ? "border-danger bg-danger"
                        : "border-border-strong bg-surface"
                }`}
              />
              {!last && (
                <span
                  className={`mt-s4 flex-1 border-s-2 ${state === "done" ? "border-primary" : "border-border"}`}
                />
              )}
            </span>
            <div className={last ? "min-w-0 flex-1" : "min-w-0 flex-1 pb-s12"}>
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
    /** The main choice. It sits beside the close button, never above it. */
    action?: ReactNode;
    onDismiss?: () => void;
  };
export function Dialog({
  children,
  label,
  close,
  sheet,
  action,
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
            ? "modal modal-sheet mb-0 w-full max-w-lg overscroll-contain rounded-t-banner bg-surface p-s24 text-ink md:mb-auto md:rounded-banner"
            : "modal max-w-md overscroll-contain rounded-banner bg-surface p-s24 text-ink"
        }
      >
        <h2 className="display text-web-2xl text-ink">{label}</h2>
        <div className="my-s16">{children}</div>
        <div className="modal-actions">
          {action}
          <Button variant="secondary" onClick={() => ref.current?.close()}>
            {close}
          </Button>
        </div>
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
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className="store-drawer m-0 h-dvh max-h-full overscroll-contain bg-canvas text-ink"
    >
      {children}
    </dialog>
  );
}

const STAR_PATH =
  "M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.51L12 17.32l-5.84 3.07 1.12-6.51-4.73-4.61 6.53-.95L12 2.4z";

function StarSvg({
  fill,
  sizeClass,
  clipId,
}: {
  fill: "full" | "half" | "empty";
  sizeClass: string;
  clipId: string;
}) {
  if (fill === "half") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={`${sizeClass} shrink-0 rtl:-scale-x-100`}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="12" height="24" />
          </clipPath>
        </defs>
        <path
          d={STAR_PATH}
          className="fill-surface-muted stroke-border-strong"
          strokeWidth="1.5"
        />
        <path
          d={STAR_PATH}
          clipPath={`url(#${clipId})`}
          className="fill-gold stroke-gold"
          strokeWidth="1.5"
        />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`${sizeClass} shrink-0`}
    >
      <path
        d={STAR_PATH}
        className={
          fill === "full"
            ? "fill-gold stroke-gold"
            : "fill-surface-muted stroke-border-strong"
        }
        strokeWidth="1.5"
      />
    </svg>
  );
}

export type StarRatingProps = {
  value: number;
  max?: number;
  label: string;
  count?: number;
  size?: "sm" | "md";
};

export function StarRating({
  value,
  max = 5,
  label,
  count,
  size = "md",
}: StarRatingProps) {
  const uid = useId();
  const clamped = Math.max(0, Math.min(max, value));
  const rounded = Math.round(clamped * 2) / 2;
  const sizeClass = size === "sm" ? "size-s16" : "size-s20";
  return (
    <span className="inline-flex items-center gap-s4">
      <span
        role="img"
        aria-label={label}
        className="inline-flex items-center gap-s2"
      >
        {Array.from({ length: max }, (_, idx) => {
          const n = idx + 1;
          const state =
            rounded >= n ? "full" : rounded >= n - 0.5 ? "half" : "empty";
          return (
            <StarSvg
              key={n}
              fill={state}
              sizeClass={sizeClass}
              clipId={`${uid}-${n}`}
            />
          );
        })}
      </span>
      {count !== undefined && (
        <span aria-hidden="true" className="text-web-sm text-ink-2 tabular-nums">
          ({formatNumber(count)})
        </span>
      )}
    </span>
  );
}

export type StarInputProps = Busy & {
  label: string;
  value: number;
  onChange: (value: number) => void;
  max?: number;
  starLabel: (n: number) => string;
  hint?: string;
  error?: string;
  requiredText?: string;
  id?: string;
};

export function StarInput({
  label,
  value,
  onChange,
  max = 5,
  starLabel,
  hint,
  error,
  requiredText,
  disabled,
  loading,
  id,
}: StarInputProps) {
  const key = useId();
  const name = id ?? key;
  const [hovered, setHovered] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const off = !!(disabled || loading);
  const display = hovered || value;
  const describedBy =
    [hint && `${name}-hint`, error && `${name}-error`]
      .filter(Boolean)
      .join(" ") || undefined;

  function select(n: number) {
    if (off) return;
    onChange(n);
    refs.current[n - 1]?.focus();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, current: number) {
    if (off) return;
    const rtl = e.currentTarget.matches(":dir(rtl)");
    let next: number | null = null;
    if (e.key === "ArrowRight") {
      next = rtl ? Math.max(1, current - 1) : Math.min(max, current + 1);
    } else if (e.key === "ArrowLeft") {
      next = rtl ? Math.min(max, current + 1) : Math.max(1, current - 1);
    } else if (e.key === "ArrowUp") {
      next = Math.min(max, current + 1);
    } else if (e.key === "ArrowDown") {
      next = Math.max(1, current - 1);
    } else if (e.key === "Home") {
      next = 1;
    } else if (e.key === "End") {
      next = max;
    }
    if (next !== null) {
      e.preventDefault();
      select(next);
    }
  }

  return (
    <div className="min-w-0">
      <p id={`${name}-label`} className="field-label">
        {label}
        {requiredText && <RequiredMark text={requiredText} />}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={`${name}-label`}
        aria-describedby={describedBy}
        aria-invalid={!!error || undefined}
        aria-required={!!requiredText || undefined}
        aria-busy={loading}
        className="inline-flex flex-wrap items-center gap-s4"
        onMouseLeave={() => setHovered(0)}
      >
        {Array.from({ length: max }, (_, idx) => {
          const n = idx + 1;
          const checked = value === n;
          const focusable = value > 0 ? checked : n === 1;
          return (
            <button
              key={n}
              ref={(el) => {
                refs.current[idx] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={starLabel(n)}
              tabIndex={focusable ? 0 : -1}
              disabled={off}
              onMouseEnter={() => {
                if (!off) setHovered(n);
              }}
              onClick={() => select(n)}
              onKeyDown={(e) => handleKeyDown(e, n)}
              className="grid size-touch place-items-center rounded-control motion-safe:transition-transform motion-safe:duration-fast hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              <StarSvg
                fill={display >= n ? "full" : "empty"}
                sizeClass="size-s28"
                clipId={`${name}-in-${n}`}
              />
            </button>
          );
        })}
      </div>
      {hint && (
        <p className="field-hint" id={`${name}-hint`}>
          {hint}
        </p>
      )}
      {error && <FieldError id={`${name}-error`}>{error}</FieldError>}
    </div>
  );
}

export type StatCardProps = {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
};

export function StatCard({ label, value, hint, icon }: StatCardProps) {
  return (
    <div className="flex items-start gap-s12 rounded-card border border-border bg-surface p-s16 md:p-s20">
      {icon && (
        <span
          aria-hidden="true"
          className="grid size-touch shrink-0 place-items-center rounded-control bg-primary-soft text-primary"
        >
          {icon}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-web-sm font-medium text-ink-2 break-words">{label}</p>
        <p className="display mt-s4 text-web-2xl text-ink tabular-nums break-words">
          {value}
        </p>
        {hint && (
          <p className="mt-s4 text-web-xs text-ink-2 break-words">{hint}</p>
        )}
      </div>
    </div>
  );
}

export type ListRowProps = {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  end?: ReactNode;
  href?: string;
  onClick?: () => void;
  current?: boolean;
  disabled?: boolean;
};

export function ListRow({
  icon,
  title,
  subtitle,
  end,
  href,
  onClick,
  current,
  disabled,
}: ListRowProps) {
  const inner = (
    <>
      {icon && (
        <span
          aria-hidden="true"
          className={`shrink-0 ${current ? "text-primary" : "text-ink-2"}`}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 text-start">
        <span
          className={`block break-words ${current ? "font-bold text-primary" : "font-semibold text-ink"}`}
        >
          {title}
        </span>
        {subtitle && (
          <span className="mt-s2 block text-web-sm text-ink-2 break-words">
            {subtitle}
          </span>
        )}
      </span>
      {end !== undefined && end !== null && (
        <span className="ms-auto shrink-0 text-end font-semibold text-ink tabular-nums">
          {end}
        </span>
      )}
    </>
  );
  const shared =
    "flex min-h-touch w-full items-center gap-s12 rounded-control px-s12 py-s10 motion-safe:transition-colors motion-safe:duration-base";
  const interactive = current
    ? " bg-primary-soft text-primary"
    : " hover:bg-primary-soft/60 active:bg-surface-muted";

  if (href) {
    return (
      <Link
        href={href}
        disabled={disabled}
        aria-current={current ? "page" : undefined}
        className={shared + interactive}
      >
        {inner}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={
          shared +
          interactive +
          " disabled:cursor-not-allowed disabled:opacity-50"
        }
      >
        {inner}
      </button>
    );
  }
  return <div className={shared}>{inner}</div>;
}

export type LoadMoreProps = {
  hasMore: boolean;
  loading?: boolean;
  error?: string | null;
  label: string;
  loadingLabel?: string;
  retryLabel?: string;
  onLoadMore: () => void;
};

export function LoadMore({
  hasMore,
  loading = false,
  error,
  label,
  loadingLabel,
  retryLabel,
  onLoadMore,
}: LoadMoreProps) {
  if (!hasMore && !error && !loading) return null;
  return (
    <div className="flex flex-col items-center gap-s12 py-s8">
      {error && (
        <p role="alert" className="text-center text-web-sm font-medium text-danger">
          {error}
        </p>
      )}
      <Button
        variant="secondary"
        loading={loading}
        onClick={onLoadMore}
      >
        {error
          ? (retryLabel ?? label)
          : loading && loadingLabel
            ? loadingLabel
            : label}
      </Button>
    </div>
  );
}

/** The phone's own file chooser. A visible button opens it. */
export function FileInput(p: Omit<ComponentProps<"input">, "type">) {
  return <input {...p} type="file" hidden tabIndex={-1} aria-hidden="true" />;
}

export type FileUploadItem = {
  id: string;
  name: string;
  sizeBytes?: number;
  previewUrl?: string | null;
  progress?: number;
  status?: "idle" | "uploading" | "done" | "error";
  error?: string | null;
};

export type FileUploadRejection = {
  file: File;
  reason: "size" | "type" | "count";
};

export type FileUploadProps = {
  label: string;
  hint?: string;
  error?: string;
  requiredText?: string;
  accept?: string;
  maxFiles?: number;
  maxBytes?: number;
  items: FileUploadItem[];
  onPick: (files: File[]) => void;
  onReject?: (rejected: FileUploadRejection[]) => void;
  onRemove: (id: string) => void;
  pickLabel: string;
  removeLabel: (name: string) => string;
  uploadingLabel?: string;
  disabled?: boolean;
};

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;
  const tokens = accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const type = (file.type || "").toLowerCase();
  const name = (file.name || "").toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith(".")) return name.endsWith(token);
    if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

function FilePlaceholderIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-s24 fill-none stroke-current"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
    </svg>
  );
}

function RemoveIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-s18 fill-none stroke-current"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

export function FileUpload({
  label,
  hint,
  error,
  requiredText,
  accept,
  maxFiles,
  maxBytes,
  items,
  onPick,
  onReject,
  onRemove,
  pickLabel,
  removeLabel,
  uploadingLabel,
  disabled,
}: FileUploadProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const atLimit = maxFiles !== undefined && items.length >= maxFiles;
  const describedBy =
    [`${id}-label`, hint && `${id}-hint`, error && `${id}-error`]
      .filter(Boolean)
      .join(" ") || undefined;

  function handleChange(picked: File[]) {
    const accepted: File[] = [];
    const rejected: FileUploadRejection[] = [];
    let remaining =
      maxFiles !== undefined ? Math.max(0, maxFiles - items.length) : Infinity;

    for (const file of picked) {
      if (!matchesAccept(file, accept)) {
        rejected.push({ file, reason: "type" });
        continue;
      }
      if (maxBytes !== undefined && file.size > maxBytes) {
        rejected.push({ file, reason: "size" });
        continue;
      }
      if (remaining <= 0) {
        rejected.push({ file, reason: "count" });
        continue;
      }
      accepted.push(file);
      remaining--;
    }

    if (accepted.length > 0) onPick(accepted);
    if (rejected.length > 0) onReject?.(rejected);
  }

  return (
    <div className="grid gap-s12">
      <div>
        <p id={`${id}-label`} className="field-label">
          {label}
          {requiredText && <RequiredMark text={requiredText} />}
        </p>
        <input
          ref={inputRef}
          type="file"
          tabIndex={-1}
          aria-hidden="true"
          accept={accept}
          multiple={maxFiles === undefined || maxFiles > 1}
          disabled={disabled || atLimit}
          className="hidden"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (picked.length > 0) handleChange(picked);
          }}
        />
        <Button
          variant="secondary"
          disabled={disabled || atLimit}
          aria-describedby={describedBy}
          onClick={() => inputRef.current?.click()}
        >
          {pickLabel}
        </Button>
        {hint && (
          <p className="field-hint" id={`${id}-hint`}>
            {hint}
          </p>
        )}
        {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      </div>
      {items.length > 0 && (
        <ul className="grid gap-s8">
          {items.map((item) => {
            const pct = Math.max(0, Math.min(100, Math.round(item.progress ?? 0)));
            return (
              <li
                key={item.id}
                className="flex items-center gap-s12 rounded-card border border-border bg-surface p-s10"
              >
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt=""
                    className="size-s56 shrink-0 rounded-control object-cover bg-surface-muted"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="grid size-s56 shrink-0 place-items-center rounded-control bg-surface-muted text-ink-2"
                  >
                    <FilePlaceholderIcon />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-web-sm font-semibold text-ink">
                    {item.name}
                  </p>
                  {item.status === "uploading" && (
                    <div className="mt-s6">
                      <div
                        role="progressbar"
                        aria-label={uploadingLabel ?? item.name}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-s6 w-full overflow-hidden rounded-control bg-surface-muted"
                      >
                        <div
                          className="h-full bg-primary motion-safe:transition-all motion-safe:duration-fast"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {item.error && (
                    <p role="alert" className="mt-s4 text-web-xs font-medium text-danger">
                      {item.error}
                    </p>
                  )}
                </div>
                <IconButton
                  label={removeLabel(item.name)}
                  disabled={disabled}
                  onClick={() => onRemove(item.id)}
                >
                  <RemoveIcon />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
