import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart' show DateFormat;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/time/time_range.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «الخطوة 1 من 3: …» and the three bars (the checkout steps share it); only the bars without [name].
class CheckoutSteps extends StatelessWidget {
  const CheckoutSteps({required this.step, this.name, super.key});

  static const total = 3;
  final int step;
  final String? name;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      if (name != null) ...[
        Text(
          AppLocalizations.of(context).checkoutStep(step, total, name!),
          style: JText.labelM.copyWith(color: JColors.ink2),
        ),
        const SizedBox(height: JSpace.s8),
      ],
      Row(
        children: [
          for (var i = 1; i <= total; i++) ...[
            if (i > 1) const SizedBox(width: JSpace.s8),
            Expanded(
              child: Container(
                height: 4,
                decoration: BoxDecoration(
                  color: i <= step ? JColors.ember : JColors.line,
                  borderRadius: BorderRadius.circular(JRadius.pill),
                ),
              ),
            ),
          ],
        ],
      ),
    ],
  );
}

class MethodToggle extends StatelessWidget {
  const MethodToggle({required this.method, required this.onChanged, super.key});

  final Fulfilment method;
  final ValueChanged<Fulfilment> onChanged;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    Widget chip(Fulfilment m, String label) => Expanded(
      child: JChip(label: label, selected: method == m, onTap: () => onChanged(m)),
    );
    return Row(
      children: [
        chip(Fulfilment.delivery, l10n.checkoutDelivery),
        const SizedBox(width: JSpace.s8),
        chip(Fulfilment.pickup, l10n.checkoutPickup),
      ],
    );
  }
}

class CheckoutTitleRow extends StatelessWidget {
  const CheckoutTitleRow({required this.title, this.action, super.key});

  final String title;
  final Widget? action;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 44,
    child: Row(
      children: [
        Expanded(child: Text(title, style: JText.h3)),
        ?action,
      ],
    ),
  );
}

/// «التقويم» / «إضافة عنوان»: ember label with its icon.
class CheckoutLinkButton extends StatelessWidget {
  const CheckoutLinkButton({required this.icon, required this.label, required this.onTap, super.key});

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: SizedBox(
        height: 44,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 20, color: JColors.ember),
            const SizedBox(width: JSpace.s4),
            Text(label, style: JText.labelM.copyWith(color: JColors.ember)),
          ],
        ),
      ),
    ),
  );
}

/// A covered address (selectable) or one outside coverage (shown, not selectable).
class CheckoutAddressCard extends StatelessWidget {
  const CheckoutAddressCard({required this.address, required this.selected, required this.onTap, super.key});

  final Address address;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final off = onTap == null;
    final title = [address.label, ?address.district].join(' · ');
    final line = [
      address.city,
      address.street,
    ].whereType<String>().where((s) => s.trim().isNotEmpty).join(context.lang == 'en' ? ', ' : '، ');
    return Semantics(
      button: !off,
      selected: selected,
      enabled: !off,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
          decoration: BoxDecoration(
            color: off ? JColors.sand : JColors.paper,
            borderRadius: BorderRadius.circular(JRadius.md),
            border: selected ? Border.all(color: JColors.ember, width: 2) : Border.all(color: JColors.line),
          ),
          child: Row(
            children: [
              SizedBox(
                width: 24,
                child: off
                    ? const Icon(JIcons.prohibit, size: 24, color: JColors.ink2)
                    : selected
                    ? const Icon(JIcons.checkCircleFill, size: 24, color: JColors.ember)
                    : null,
              ),
              const SizedBox(width: JSpace.s12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: JText.labelM.copyWith(color: off ? JColors.ink2 : JColors.ink)),
                    if (line.isNotEmpty) ...[
                      const SizedBox(height: JSpace.s4),
                      Text(line, style: JText.bodyM.copyWith(color: JColors.ink2)),
                    ],
                    if (off) ...[
                      const SizedBox(height: JSpace.s4),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: JSpace.s8, vertical: JSpace.s4),
                        decoration: BoxDecoration(
                          color: JColors.dangerBg,
                          borderRadius: BorderRadius.circular(JRadius.pill),
                        ),
                        child: Text(l10n.checkoutOutOfCoverage, style: JText.labelM.copyWith(color: JColors.danger)),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Figma 118-10199.
class NoCoveredAddress extends StatelessWidget {
  const NoCoveredAddress({required this.onAdd, super.key});

  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Padding(
      padding: const EdgeInsets.all(JSpace.s24),
      child: Column(
        children: [
          Container(
            width: 88,
            height: 88,
            decoration: const BoxDecoration(color: JColors.sand, shape: BoxShape.circle),
            child: const Icon(JIcons.mapPin, size: 40, color: JColors.ink2),
          ),
          const SizedBox(height: JSpace.s12),
          Text(l10n.checkoutNoCoveredTitle, style: JText.h2, textAlign: TextAlign.center),
          const SizedBox(height: JSpace.s12),
          Text(
            l10n.checkoutNoCoveredBody,
            style: JText.bodyM.copyWith(color: JColors.ink2),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: JSpace.s12),
          JButton(label: l10n.addrAddShort, variant: JButtonVariant.secondary, onPressed: onAdd),
        ],
      ),
    );
  }
}

/// Store, address, pickup hours and its point on the map. Directions and calling the store need a URL
/// launcher, which the app does not have yet (not-built-yet.md, signoff.md).
class PickupCard extends ConsumerWidget {
  const PickupCard({required this.pickup, super.key});

  final PickupInfo pickup;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    final instructions = pickup.instructions?.of(lang);
    return Container(
      padding: const EdgeInsets.all(JSpace.s16),
      decoration: BoxDecoration(
        color: JColors.paper,
        borderRadius: BorderRadius.circular(JRadius.md),
        border: Border.all(color: JColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(JIcons.storefront, size: 24, color: JColors.ember),
              const SizedBox(width: JSpace.s12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(pickup.name.of(lang), style: JText.labelM),
                    if (pickup.address case final address?) ...[
                      const SizedBox(height: JSpace.s4),
                      Text(address.of(lang), style: JText.bodyM.copyWith(color: JColors.ink2)),
                    ],
                    if (pickup.opensAt != null && pickup.closesAt != null) ...[
                      const SizedBox(height: JSpace.s4),
                      Row(
                        children: [
                          const Icon(JIcons.clock, size: 16, color: JColors.ink2),
                          const SizedBox(width: JSpace.s8),
                          Expanded(
                            child: Text(
                              l10n.checkoutPickupHours(timeRange(l10n, pickup.opensAt!, pickup.closesAt!)),
                              style: JText.bodyM.copyWith(color: JColors.ink2),
                            ),
                          ),
                        ],
                      ),
                    ],
                    if (instructions != null && instructions.isNotEmpty) ...[
                      const SizedBox(height: JSpace.s4),
                      Text(instructions, style: JText.bodyM.copyWith(color: JColors.ink2)),
                    ],
                  ],
                ),
              ),
            ],
          ),
          // The store's point, not draggable; the button below opens directions.
          if (pickup.point case final point?) ...[
            const SizedBox(height: JSpace.s12),
            IgnorePointer(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(JRadius.md),
                child: SizedBox(
                  height: 56,
                  child: MapPicker(
                    initial: point,
                    onIdle: (_) {},
                    pin: const Icon(JIcons.mapPinFill, size: 28, color: JColors.ink2),
                    useGoogle: ref.watch(envProvider).hasMapsKey,
                  ),
                ),
              ),
            ),
          ],
          const SizedBox(height: JSpace.s12),
          // 118-9741: «اتصال بالمتجر» (only with a phone), and directions to the pickup point in maps.
          if (pickup.phone case final phone?) ...[
            JButton(
              label: l10n.checkoutCallStore,
              variant: JButtonVariant.secondary,
              expand: true,
              onPressed: () => ref.read(urlLauncherProvider)(Uri(scheme: 'tel', path: phone)),
            ),
            const SizedBox(height: JSpace.s8),
          ],
          if (pickup.point case final point?)
            JButton(
              label: l10n.checkoutDirections,
              variant: JButtonVariant.secondary,
              expand: true,
              onPressed: () => ref.read(urlLauncherProvider)(directionsUri(point)),
            ),
        ],
      ),
    );
  }
}

/// Directions to [p] in the maps app (Google Maps' universal link opens the app or the browser).
Uri directionsUri(GeoPoint p) => Uri.https('www.google.com', '/maps/dir/', {
  'api': '1',
  'destination': '${p.latitude},${p.longitude}',
});

/// An Adha slot's Riyadh `HH:mm` bounds, in the app's one window format.
String adhaSlotText(AppLocalizations l10n, String start, String end) => timeRange(l10n, start, end);

/// A slot can take [carcasses] more (adha.md §4.3: DAY_FULL otherwise).
bool adhaSlotFits(AdhaSlot s, int carcasses) => s.isAvailable && s.remaining >= carcasses;

/// «الأربعاء 11 نوفمبر».
String dayText(BuildContext context, DateTime d) {
  final lang = context.lang;
  return '${DateFormat('EEEE', lang).format(d)} ${d.day} ${DateFormat('MMMM', lang).format(d)}';
}

class PausedBanner extends StatelessWidget {
  const PausedBanner({required this.message, super.key});

  /// The admin's message.
  final String message;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
    decoration: BoxDecoration(
      color: JColors.warningBg,
      borderRadius: BorderRadius.circular(JRadius.md),
      border: Border.all(color: JColors.warning),
    ),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Icon(JIcons.pauseCircleFill, size: 24, color: JColors.warning),
        const SizedBox(width: JSpace.s12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                AppLocalizations.of(context).checkoutPausedTitle,
                style: JText.labelM.copyWith(color: JColors.warning),
              ),
              if (message.isNotEmpty) ...[
                const SizedBox(height: JSpace.s4),
                Text(message, style: JText.bodyM.copyWith(color: JColors.ink2)),
              ],
            ],
          ),
        ),
      ],
    ),
  );
}

/// Icon and text of a day's reason; unknown future codes read «غير متاح».
(IconData, String) _reason(AppLocalizations l10n, String? reason) => switch (reason) {
  DayReason.closed => (JIcons.lockSimple, l10n.checkoutDayClosed),
  DayReason.full => (JIcons.usersThree, l10n.checkoutDayFull),
  DayReason.pastCutoff => (JIcons.clockCountdown, l10n.checkoutDayPastCutoff),
  DayReason.vendorClosed => (JIcons.storefront, l10n.checkoutDayVendorClosed),
  DayReason.outsideHorizon => (JIcons.calendarX, l10n.checkoutDayOutsideHorizon),
  DayReason.cutNotAllowed => (JIcons.prohibit, l10n.adhaErrCutNotAllowed),
  DayReason.cookingNotAllowed => (JIcons.prohibit, l10n.adhaErrCookingNotAllowed),
  _ => (JIcons.prohibit, l10n.checkoutDayUnavailable),
};

/// Why a day cannot be chosen, for a message.
String dayReasonText(AppLocalizations l10n, String? reason) => _reason(l10n, reason).$2;

/// The days in a row. Disabled days stay tappable: the card below then explains why.
class DayStrip extends StatelessWidget {
  const DayStrip({
    required this.days,
    required this.selected,
    required this.onTap,
    super.key,
    this.locked = false,
    this.checkIcon = true,
  });

  final List<CheckoutDay> days;
  final String? selected;
  final ValueChanged<String> onTap;

  /// A reserved animal before its deposit: every day is drawn locked and nothing can be tapped.
  final bool locked;

  /// The chosen day's check mark; the animal's strip (Figma 131-73817) has none.
  final bool checkIcon;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 76,
    child: ListView.separated(
      scrollDirection: Axis.horizontal,
      itemCount: days.length,
      separatorBuilder: (_, _) => const SizedBox(width: JSpace.s8),
      itemBuilder: (context, i) => _DayCell(
        day: days[i],
        selected: days[i].date == selected,
        locked: locked,
        checkIcon: checkIcon,
        onTap: () => onTap(days[i].date),
      ),
    ),
  );
}

/// A day of the strip (64×76, weekday and number) or of the calendar ([compact]: 44×44, number only).
class _DayCell extends StatelessWidget {
  const _DayCell({
    required this.day,
    required this.selected,
    required this.onTap,
    this.compact = false,
    this.locked = false,
    this.checkIcon = true,
  });

  final CheckoutDay day;
  final bool selected;
  final VoidCallback onTap;
  final bool compact;
  final bool locked;
  final bool checkIcon;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final d = day.day;
    final lang = context.lang;
    // A season day reads its name and «10 ذو الحجة» (adha.md §4.3).
    final hijri = day.hijriDay == null ? null : l10n.adhaHijriDay(day.hijriDay!);
    final open = day.available && !locked;
    final chosen = selected && open;
    final fg = chosen ? JColors.paper : (open ? JColors.ink : JColors.ink2);
    final (reasonIcon, reasonText) = _reason(l10n, day.reason);
    final icon = locked
        ? JIcons.lockSimple
        : chosen
        ? (checkIcon ? JIcons.check : null)
        : (day.available ? null : reasonIcon);
    final cell = GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: locked ? null : onTap,
      child: Container(
        width: compact ? 44 : (hijri == null ? 64 : 112),
        height: compact ? 44 : 76,
        decoration: BoxDecoration(
          color: chosen ? JColors.ember : (open ? JColors.paper : JColors.sand),
          borderRadius: BorderRadius.circular(JRadius.md),
          border: selected && !open && !locked
              ? Border.all(color: JColors.ember, width: 2)
              : open && !chosen
              ? Border.all(color: JColors.line)
              : null,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (!compact)
              Text(
                day.label?.of(lang) ?? DateFormat(lang == 'en' ? 'EEE' : 'EEEE', lang).format(d),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: JText.caption.copyWith(color: fg),
              ),
            Text(
              compact || hijri == null ? '${d.day}' : hijri,
              maxLines: 1,
              style: (compact || hijri != null ? JText.labelM : JText.h3).copyWith(color: fg),
            ),
            if (icon != null) Icon(icon, size: compact || !checkIcon ? 14 : 16, color: fg),
          ],
        ),
      ),
    );
    return Semantics(
      button: true,
      enabled: !locked,
      selected: chosen,
      label: [
        ?day.label?.of(lang),
        ?hijri,
        dayText(context, d),
        if (!open && !locked) reasonText,
      ].join(lang == 'en' ? ', ' : '، '),
      excludeSemantics: true,
      child: open || locked ? cell : Tooltip(message: reasonText, child: cell),
    );
  }
}

class DayWindowCard extends StatelessWidget {
  const DayWindowCard({required this.day, required this.method, this.window, super.key});

  final CheckoutDay day;
  final Fulfilment method;

  /// The chosen Adha slot's window, else the day's.
  final TimeWindow? window;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final w = window ?? day.window!; // shown only with a window
    final range = timeRange(l10n, w.start, w.end);
    return _InfoCard(
      icon: JIcons.clock,
      iconColor: JColors.ember,
      title: method == Fulfilment.delivery ? l10n.checkoutDeliveryWindow(range) : l10n.checkoutPickupWindow(range),
      titleStyle: JText.bodyL,
      body: l10n.checkoutRiyadhTime(dayText(context, day.day)),
    );
  }
}

/// The Adha day's slots «من 7 ص إلى 11 ص · 12 موعد متبقٍ»; a full one reads «مكتمل» and cannot be chosen.
class AdhaSlots extends StatelessWidget {
  const AdhaSlots({
    required this.slots,
    required this.carcasses,
    required this.selected,
    required this.onTap,
    super.key,
  });

  final List<AdhaSlot> slots;
  final int carcasses;
  final String? selected;
  final ValueChanged<String> onTap;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Wrap(
      spacing: JSpace.s8,
      runSpacing: JSpace.s8,
      children: [
        for (final s in slots)
          JChip(
            label:
                '${adhaSlotText(l10n, s.start, s.end)}'
                ' · ${s.isAvailable ? l10n.adhaRemaining(s.remaining) : l10n.adhaFull}',
            selected: s.id == selected,
            onTap: adhaSlotFits(s, carcasses) ? () => onTap(s.id) : null,
          ),
      ],
    );
  }
}

/// [errorText], except that a full slot of an [adha] cart reads «اكتملت هذه الفترة…» (DAY_FULL, adha.md §4.4).
String checkoutErrorText(BuildContext context, Object error, {required bool adha}) =>
    adha && ApiError.from(error).code == FulfilmentError.dayFull
    ? AppLocalizations.of(context).adhaErrSlotFull
    : errorText(context, error);

/// Figma 118-10342 / 118-10426 / 118-10510: why the tapped day cannot be chosen.
class DayReasonCard extends StatelessWidget {
  const DayReasonCard({required this.day, super.key});

  final CheckoutDay day;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final (icon, text) = _reason(l10n, day.reason);
    return _InfoCard(
      icon: icon,
      iconColor: JColors.warning,
      title: text,
      titleStyle: JText.labelM.copyWith(color: JColors.warning),
      body: l10n.checkoutPickAnother(dayText(context, day.day)),
      background: JColors.warningBg,
    );
  }
}

class _InfoCard extends StatelessWidget {
  const _InfoCard({
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.titleStyle,
    required this.body,
    this.background,
  });

  final IconData icon;
  final Color iconColor;
  final String title;
  final TextStyle titleStyle;
  final String body;

  /// Null: the paper card with its line.
  final Color? background;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
    decoration: BoxDecoration(
      color: background ?? JColors.paper,
      borderRadius: BorderRadius.circular(JRadius.md),
      border: background == null ? Border.all(color: JColors.line) : null,
    ),
    child: Row(
      children: [
        Icon(icon, size: 24, color: iconColor),
        const SizedBox(width: JSpace.s12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: titleStyle),
              const SizedBox(height: 2),
              Text(body, style: JText.bodyM.copyWith(color: JColors.ink2)),
            ],
          ),
        ),
      ],
    ),
  );
}

/// «دليل الأيام»: one line per reason among the days.
class DaysLegend extends StatelessWidget {
  const DaysLegend({required this.days, super.key});

  final List<CheckoutDay> days;

  static const List<String> _order = [
    DayReason.closed,
    DayReason.full,
    DayReason.pastCutoff,
    DayReason.vendorClosed,
    DayReason.outsideHorizon,
  ];

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final reasons = {for (final d in days) ?d.reason};
    final shown = [..._order.where(reasons.contains), ...reasons.where((r) => !_order.contains(r))];
    if (shown.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(l10n.checkoutDaysLegend, style: JText.labelM),
        for (final r in shown)
          if (_reason(l10n, r) case (final icon, final text))
            Padding(
              padding: const EdgeInsets.only(top: JSpace.s8),
              child: Row(
                children: [
                  Container(
                    width: 28,
                    height: 28,
                    decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.sm)),
                    child: Icon(icon, size: 16, color: JColors.ink2),
                  ),
                  const SizedBox(width: JSpace.s12),
                  Expanded(
                    child: Text(text, style: JText.bodyM.copyWith(color: JColors.ink2)),
                  ),
                ],
              ),
            ),
      ],
    );
  }
}

/// Figma 118-10251, also used when the address book does not load.
class CheckoutErrorCard extends StatelessWidget {
  const CheckoutErrorCard({required this.title, required this.body, required this.onRetry, super.key});

  final String title;
  final String body;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(JSpace.s16),
    decoration: BoxDecoration(
      color: JColors.dangerBg,
      borderRadius: BorderRadius.circular(JRadius.md),
      border: Border.all(color: JColors.danger),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(JIcons.warningCircle, size: 24, color: JColors.danger),
            const SizedBox(width: JSpace.s12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: JText.labelM.copyWith(color: JColors.danger)),
                  const SizedBox(height: JSpace.s4),
                  Text(body, style: JText.bodyM.copyWith(color: JColors.ink2)),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: JSpace.s12),
        Align(
          alignment: AlignmentDirectional.centerStart, // under the text, as 118-10251 draws it
          child: JButton(
            label: AppLocalizations.of(context).retry,
            size: JButtonSize.s,
            variant: JButtonVariant.secondary,
            onPressed: onRetry,
          ),
        ),
      ],
    ),
  );
}

/// The days did not load. A refusal from the server (e.g. an item that cannot be picked up) says why.
class DaysError extends StatelessWidget {
  const DaysError({required this.error, required this.onRetry, super.key});

  final Object error;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final code = ApiError.from(error).code;
    final generic = code == ApiError.network || code == ApiError.unknown;
    return CheckoutErrorCard(
      title: l10n.checkoutDaysErrorTitle,
      body: generic ? l10n.checkoutDaysErrorBody : errorText(context, error),
      onRetry: onRetry,
    );
  }
}

class DaysSkeleton extends StatelessWidget {
  const DaysSkeleton({super.key});

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 76,
    child: ListView.separated(
      scrollDirection: Axis.horizontal,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: 5,
      separatorBuilder: (_, _) => const SizedBox(width: JSpace.s8),
      itemBuilder: (_, _) => Container(
        width: 64,
        decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.md)),
      ),
    ),
  );
}

/// Figma 118-9829: the month grid (weeks start on Saturday) with the same day states and the key.
class CalendarSheet extends StatefulWidget {
  const CalendarSheet({required this.days, required this.selected, super.key});

  final List<CheckoutDay> days;
  final String? selected;

  @override
  State<CalendarSheet> createState() => _CalendarSheetState();
}

class _CalendarSheetState extends State<CalendarSheet> {
  late String? _selected = widget.selected;
  late final List<DateTime> _months = {
    for (final d in widget.days) DateTime.utc(d.day.year, d.day.month),
  }.toList();
  late int _month = () {
    final i = _months.indexWhere(
      (m) => widget.days.any((d) => d.date == _selected && d.day.year == m.year && d.day.month == m.month),
    );
    return i < 0 ? 0 : i;
  }();

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    final month = _months[_month];
    final byDay = {
      for (final d in widget.days)
        if (d.day.year == month.year && d.day.month == month.month) d.day.day: d,
    };
    final length = DateTime.utc(month.year, month.month + 1, 0).day;
    final lead = (month.weekday + 1) % 7; // Saturday first
    final cells = [...List<int?>.filled(lead, null), for (var i = 1; i <= length; i++) i];
    final rtl = Directionality.of(context) == TextDirection.rtl;
    // Saturday 2026-11-07 … Friday 2026-11-13: only the names are read.
    final weekdays = [for (var i = 0; i < 7; i++) DateTime.utc(2026, 11, 7 + i)];

    Widget nav(int step, IconData icon, String label) {
      final to = _month + step;
      final enabled = to >= 0 && to < _months.length;
      return Semantics(
        button: true,
        enabled: enabled,
        label: label,
        child: GestureDetector(
          onTap: enabled ? () => setState(() => _month = to) : null,
          child: Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: JColors.paper,
              shape: BoxShape.circle,
              border: Border.all(color: JColors.line),
            ),
            child: Icon(icon, size: 20, color: enabled ? JColors.ink : JColors.mutedSoft),
          ),
        ),
      );
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            nav(-1, rtl ? JIcons.caretRight : JIcons.caretLeft, l10n.checkoutPreviousMonth),
            Expanded(
              child: Text(
                '${DateFormat('MMMM', lang).format(month)} ${month.year}',
                textAlign: TextAlign.center,
                style: JText.h3,
              ),
            ),
            nav(1, rtl ? JIcons.caretLeft : JIcons.caretRight, l10n.checkoutNextMonth),
          ],
        ),
        const SizedBox(height: JSpace.s16),
        Center(
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: SizedBox(
              width: 7 * 44 + 6 * 4,
              child: Column(
                children: [
                  Row(
                    children: [
                      for (final (i, w) in weekdays.indexed) ...[
                        if (i > 0) const SizedBox(width: JSpace.s4),
                        SizedBox(
                          width: 44,
                          child: Text(
                            DateFormat('EEE', lang).format(w),
                            textAlign: TextAlign.center,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: JText.caption.copyWith(color: JColors.ink2),
                          ),
                        ),
                      ],
                    ],
                  ),
                  for (var week = 0; week * 7 < cells.length; week++) ...[
                    const SizedBox(height: JSpace.s4),
                    Row(
                      children: [
                        for (var i = week * 7; i < week * 7 + 7; i++) ...[
                          if (i > week * 7) const SizedBox(width: JSpace.s4),
                          if (i < cells.length && byDay[cells[i]] != null)
                            _DayCell(
                              day: byDay[cells[i]]!,
                              selected: byDay[cells[i]]!.date == _selected,
                              compact: true,
                              onTap: () => setState(() => _selected = byDay[cells[i]]!.date),
                            )
                          else
                            SizedBox(
                              width: 44,
                              height: 44,
                              child: i < cells.length && cells[i] != null
                                  ? Center(
                                      child: Text(
                                        '${cells[i]}',
                                        style: JText.labelM.copyWith(color: JColors.ink2),
                                      ),
                                    )
                                  : null,
                            ),
                        ],
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: JSpace.s16),
        DaysLegend(days: widget.days),
        const SizedBox(height: JSpace.s16),
        JButton(
          label: l10n.checkoutConfirmDay,
          expand: true,
          onPressed: _selected == null ? null : () => Navigator.of(context).pop(_selected),
        ),
      ],
    );
  }
}
