import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart' show DateFormat, NumberFormat;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/charity/domain/charity.dart';
import 'package:jazlah/features/charity/presentation/charity_providers.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The choice carried from «اختيار السهم» to «النيّة».
@immutable
class CharityChoice {
  const CharityChoice(this.option, this.shares);

  final CharityOption option;
  final int shares;

  int get total => option.priceHalalas * shares;
}

String _price(AppLocalizations l10n, int halalas) => l10n.productPrice(formatHalalas(halalas));

String _day(BuildContext context, String date) {
  final d = calendarDate(date);
  final lang = Localizations.localeOf(context).languageCode;
  return '${DateFormat('EEEE', lang).format(d)} ${d.day} ${DateFormat('MMMM', lang).format(d)}';
}

Widget _scaffold(BuildContext context, String title, Widget body, {Widget? footer, VoidCallback? onBack}) {
  final l10n = AppLocalizations.of(context);
  return Scaffold(
    body: SafeArea(
      bottom: false,
      child: Column(
        children: [
          JAppHeader.page(title: title, cartLabel: l10n.cart, onBack: onBack ?? () => popOrHome(context)),
          Expanded(child: body),
          if (footer != null)
            Padding(
              padding: EdgeInsets.fromLTRB(
                JSpace.s16,
                0,
                JSpace.s16,
                JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom,
              ),
              child: footer,
            ),
        ],
      ),
    ),
  );
}

Widget _loading() => ListView(
  padding: const EdgeInsets.all(JSpace.s16),
  children: const [
    JSkeletonRow(),
    SizedBox(height: JSpace.s12),
    JSkeletonRow(),
    SizedBox(height: JSpace.s12),
    JSkeletonRow(),
  ],
);

Widget _error(AppLocalizations l10n, VoidCallback retry) => Center(
  child: JEmptyState(
    kind: JEmptyStateKind.error,
    title: l10n.charityError,
    body: l10n.ordersErrorBody,
    actionLabel: l10n.retry,
    onAction: retry,
  ),
);

/// The rounded photo used across the flow (an API URL or a bundled asset); sand while missing.
Widget _photo(String? url, double w, double h, {double radius = JRadius.sm}) => ClipRRect(
  borderRadius: BorderRadius.circular(radius),
  child: SizedBox(width: w, height: h, child: CatalogImage(url)),
);

/// The Sahm Al-Khair row on the Services tab (Figma 227-43938), shown only with the `charity` flag.
class CharityServiceCard extends ConsumerWidget {
  const CharityServiceCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final featured = ref.watch(charityHomeProvider).value?.featured;
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => context.push(Routes.charity),
        child: CartCard(
          gap: 0,
          padding: JSpace.s16,
          children: [
            Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: const BoxDecoration(color: JColors.sand, shape: BoxShape.circle),
                  child: const Icon(JIcons.pawPrint, size: 22, color: JColors.brand),
                ),
                const SizedBox(width: JSpace.s12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(l10n.charityTitle, style: JText.h3),
                      Text(
                        featured?.batch == null
                            ? l10n.charityTagline
                            : l10n.charityServiceLine(featured!.batch!.sharesLeft, featured.batch!.number),
                        style: JText.bodyM.copyWith(color: JColors.ink2),
                      ),
                    ],
                  ),
                ),
                Icon(
                  Directionality.of(context) == TextDirection.rtl ? JIcons.caretLeft : JIcons.caretRight,
                  size: 16,
                  color: JColors.muted,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// «سهم الخير» (CHR-MOB-1 #180, Figma 352-33711; loading 352-39755, empty 352-39866, error 352-39955).
class CharityScreen extends ConsumerWidget {
  const CharityScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final home = ref.watch(charityHomeProvider);
    final Widget body;
    if (home.hasError && !home.hasValue) {
      body = _error(l10n, () => ref.invalidate(charityHomeProvider));
    } else if (home.value case final h?) {
      final featured = h.featured;
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          _Hero(imageUrl: h.heroImageUrl),
          const SizedBox(height: JSpace.s16),
          if (featured == null)
            JEmptyState(kind: JEmptyStateKind.search, title: l10n.charityEmpty, body: l10n.charityEmptyBody)
          else
            _BatchCard(option: featured),
          const SizedBox(height: JSpace.s24),
          Text(l10n.charityImpact, style: JText.h3),
          const SizedBox(height: JSpace.s12),
          Row(
            children: [
              for (final (i, (value, label)) in [
                (h.animalsThisMonth, l10n.charityAnimals),
                (h.familiesThisMonth, l10n.charityFamilies),
                (h.mealsThisMonth, l10n.charityMeals),
              ].indexed) ...[
                if (i > 0) const SizedBox(width: JSpace.s8),
                Expanded(
                  child: _Stat(value: NumberFormat.decimalPattern('en').format(value), label: label),
                ),
              ],
            ],
          ),
          const SizedBox(height: JSpace.s24),
          Text(l10n.charityHowTitle, style: JText.h3),
          const SizedBox(height: JSpace.s12),
          CartCard(
            gap: JSpace.s16,
            padding: JSpace.s16,
            children: [
              for (final (i, (title, body)) in [
                (l10n.charityHow1, l10n.charityHow1Body),
                (l10n.charityHow2, l10n.charityHow2Body),
                (l10n.charityHow3, l10n.charityHow3Body),
                (l10n.charityHow4, l10n.charityHow4Body),
              ].indexed)
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(title, style: JText.labelM),
                          Text(body, style: JText.bodyM.copyWith(color: JColors.ink2)),
                        ],
                      ),
                    ),
                    const SizedBox(width: JSpace.s12),
                    Container(
                      width: 32,
                      height: 32,
                      alignment: Alignment.center,
                      decoration: const BoxDecoration(color: JColors.brand, shape: BoxShape.circle),
                      child: Text('${i + 1}', style: JText.labelM.copyWith(color: JColors.goldLight)),
                    ),
                  ],
                ),
            ],
          ),
        ],
      );
    } else {
      body = _loading();
    }
    return _scaffold(context, l10n.charityTitle, body);
  }
}

class _Hero extends StatelessWidget {
  const _Hero({this.imageUrl});

  final String? imageUrl;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return ClipRRect(
      borderRadius: BorderRadius.circular(JRadius.md),
      child: SizedBox(
        height: 170,
        child: Stack(
          fit: StackFit.expand,
          children: [
            CatalogImage(imageUrl),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0x00000000), Color(0xB3240709)],
                ),
              ),
            ),
            PositionedDirectional(
              start: JSpace.s16,
              end: JSpace.s16,
              bottom: JSpace.s16,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  JBadge(label: l10n.charityOngoing, icon: JIcons.starFill),
                  const SizedBox(height: JSpace.s8),
                  Text(l10n.charityTitle, style: JText.displayL.copyWith(color: JColors.paper)),
                  Text(l10n.charityTagline, style: JText.bodyM.copyWith(color: JColors.sand)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _BatchCard extends StatelessWidget {
  const _BatchCard({required this.option});

  final CharityOption option;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final b = option.batch!;
    final lang = Localizations.localeOf(context).languageCode;
    return Container(
      padding: const EdgeInsets.all(JSpace.s16),
      decoration: BoxDecoration(color: JColors.brand, borderRadius: BorderRadius.circular(JRadius.md)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  l10n.charityBatch(
                    option.kind == CharityKind.calfShare ? l10n.charityCalf : l10n.charityCamel,
                    b.number,
                  ),
                  style: JText.h3.copyWith(color: JColors.paper),
                ),
              ),
              if (b.slaughterDate case final d?)
                Text(
                  l10n.charitySlaughterOn(DateFormat('EEEE', lang).format(calendarDate(d))),
                  style: JText.caption.copyWith(color: JColors.sand),
                ),
            ],
          ),
          const SizedBox(height: JSpace.s12),
          Row(
            children: [
              for (var i = 0; i < b.sharesTotal; i++) ...[
                if (i > 0) const SizedBox(width: 6),
                Expanded(
                  child: Container(
                    height: 6,
                    decoration: BoxDecoration(
                      color: i < b.sharesTaken ? JColors.goldLight : JColors.paper,
                      borderRadius: BorderRadius.circular(JRadius.pill),
                    ),
                  ),
                ),
              ],
            ],
          ),
          const SizedBox(height: JSpace.s8),
          Row(
            children: [
              Expanded(
                child: Text(
                  l10n.charitySharesOf(b.sharesTaken, b.sharesTotal),
                  style: JText.caption.copyWith(color: JColors.sand),
                ),
              ),
              Text(l10n.charitySharesLeft(b.sharesLeft), style: JText.caption.copyWith(color: JColors.goldLight)),
            ],
          ),
          const SizedBox(height: JSpace.s16),
          Semantics(
            button: true,
            child: GestureDetector(
              onTap: () => context.push(Routes.charityChoose),
              child: Container(
                height: 48,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: JColors.paper, borderRadius: BorderRadius.circular(JRadius.md)),
                child: Text(
                  l10n.charityContribute(_price(l10n, option.priceHalalas)),
                  style: JText.labelM.copyWith(color: JColors.brand),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat({required this.value, required this.label});

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) => CartCard(
    gap: JSpace.s4,
    padding: JSpace.s16,
    children: [
      Text(value, style: JText.h2, textAlign: TextAlign.center),
      Text(
        label,
        style: JText.caption.copyWith(color: JColors.ink2),
        textAlign: TextAlign.center,
      ),
    ],
  );
}

/// «اختيار السهم» (Figma 352-33831): the kind, then how many shares.
class CharityChooseScreen extends ConsumerStatefulWidget {
  const CharityChooseScreen({super.key});

  @override
  ConsumerState<CharityChooseScreen> createState() => _CharityChooseScreenState();
}

class _CharityChooseScreenState extends ConsumerState<CharityChooseScreen> {
  CharityKind? _kind;
  int _shares = 1;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final home = ref.watch(charityHomeProvider);
    final h = home.value;
    if (h == null) {
      return _scaffold(
        context,
        l10n.charityChooseTitle,
        home.hasError ? _error(l10n, () => ref.invalidate(charityHomeProvider)) : _loading(),
      );
    }
    final available = [
      for (final o in h.options)
        if (!o.shared || (o.batch?.sharesLeft ?? 0) > 0) o,
    ];
    final option = available.where((o) => o.kind == _kind).firstOrNull ?? available.firstOrNull;
    final max = option == null ? 1 : (option.shared ? option.batch!.sharesLeft : 10);
    final shares = _shares.clamp(1, max);
    final total = (option?.priceHalalas ?? 0) * shares;
    return _scaffold(
      context,
      l10n.charityChooseTitle,
      ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          Text(l10n.charityChooseHeading, style: JText.h2),
          const SizedBox(height: JSpace.s16),
          for (final o in available) ...[
            Semantics(
              button: true,
              selected: o == option,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => setState(() {
                  _kind = o.kind;
                  _shares = 1;
                }),
                child: Container(
                  padding: const EdgeInsets.all(JSpace.s12),
                  decoration: BoxDecoration(
                    color: JColors.paper,
                    borderRadius: BorderRadius.circular(JRadius.md),
                    border: o == option ? Border.all(color: JColors.ember, width: 2) : Border.all(color: JColors.line),
                  ),
                  child: Row(
                    children: [
                      _photo(o.imageUrl, 60, 60),
                      const SizedBox(width: JSpace.s12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(o.name.of(lang), style: JText.labelM),
                            Text(
                              o.shared ? l10n.charityOnFull(o.sharesPerAnimal) : l10n.charityWithin48,
                              style: JText.caption.copyWith(color: JColors.ink2),
                            ),
                          ],
                        ),
                      ),
                      Text(
                        _price(l10n, o.priceHalalas),
                        style: JText.labelM.copyWith(color: o == option ? JColors.ember : JColors.ink),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: JSpace.s12),
          ],
          if (option != null)
            CartCard(
              gap: 0,
              padding: JSpace.s16,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(l10n.charityShareCount, style: JText.labelM),
                          if (option.shared)
                            Text(
                              l10n.charityLeftInBatch(option.batch!.sharesLeft),
                              style: JText.caption.copyWith(color: JColors.ink2),
                            ),
                        ],
                      ),
                    ),
                    JStepper(
                      value: shares,
                      max: max,
                      decreaseLabel: l10n.charityFewer,
                      increaseLabel: l10n.charityMore,
                      onChanged: (v) => setState(() => _shares = v),
                    ),
                  ],
                ),
              ],
            ),
          const SizedBox(height: JSpace.s12),
          Container(
            padding: const EdgeInsets.all(JSpace.s12),
            decoration: BoxDecoration(color: JColors.infoBg, borderRadius: BorderRadius.circular(JRadius.md)),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Text(l10n.charityRule, style: JText.bodyM.copyWith(color: JColors.info)),
                ),
                const SizedBox(width: JSpace.s8),
                const Icon(JIcons.info, size: 18, color: JColors.info),
              ],
            ),
          ),
        ],
      ),
      footer: JButton(
        label: l10n.charityNext(_price(l10n, total)),
        expand: true,
        onPressed: option == null
            ? null
            : () => context.push(Routes.charityIntention, extra: CharityChoice(option, shares)),
      ),
    );
  }
}

/// «النيّة والإهداء» (Figma 352-33928): for whom, the name, a message, the proof video, then pay.
class CharityIntentionScreen extends ConsumerStatefulWidget {
  const CharityIntentionScreen({required this.choice, super.key});

  final CharityChoice choice;

  @override
  ConsumerState<CharityIntentionScreen> createState() => _CharityIntentionScreenState();
}

class _CharityIntentionScreenState extends ConsumerState<CharityIntentionScreen> {
  CharityIntention _intention = CharityIntention.parents;
  final _name = TextEditingController();
  final _message = TextEditingController();
  bool _proof = true;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _name.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _name.dispose();
    _message.dispose();
    super.dispose();
  }

  bool get _named => _intention == CharityIntention.self || _name.text.trim().isNotEmpty;

  Future<void> _pay() async {
    final l10n = AppLocalizations.of(context);
    setState(() => _busy = true);
    try {
      final c = await ref
          .read(charityRepositoryProvider)
          .contribute(
            kind: widget.choice.option.kind,
            shares: widget.choice.shares,
            intention: _intention,
            wantsProof: _proof,
            onBehalfOf: _intention == CharityIntention.self ? null : _name.text,
            message: _message.text.trim().isEmpty ? null : _message.text.trim(),
          );
      ref
        ..invalidate(charityHomeProvider)
        ..invalidate(myContributionsProvider);
      if (mounted) context.go(Routes.charityDone, extra: c);
    } on Object catch (e) {
      if (!mounted) return;
      final full = ApiError.from(e).code == 'SHARES_UNAVAILABLE';
      showJToast(context, message: full ? l10n.charitySharesGone : l10n.charityPayFailed, kind: JToastKind.error);
      if (full) ref.invalidate(charityHomeProvider);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final c = widget.choice;
    final loyalty = ref.watch(featureOnProvider(Feature.loyalty));
    final points = c.total * charityPointsPerHundredRiyals ~/ 10000;
    return _scaffold(
      context,
      l10n.charityIntentionTitle,
      ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          Text(l10n.charityForWhom, style: JText.h2),
          const SizedBox(height: JSpace.s12),
          Wrap(
            spacing: JSpace.s8,
            runSpacing: JSpace.s8,
            children: [
              for (final i in CharityIntention.values)
                JChip(
                  label: charityIntentionLabel(l10n, i),
                  selected: _intention == i,
                  onTap: _busy ? null : () => setState(() => _intention = i),
                ),
            ],
          ),
          if (_intention != CharityIntention.self) ...[
            const SizedBox(height: JSpace.s16),
            Text(l10n.charityNameLabel, style: JText.bodyM.copyWith(color: JColors.ink2)),
            const SizedBox(height: JSpace.s8),
            JTextField(controller: _name, enabled: !_busy, helperText: l10n.charityNameHelp),
          ],
          const SizedBox(height: JSpace.s16),
          Text(l10n.charityMessageLabel, style: JText.labelM),
          const SizedBox(height: JSpace.s8),
          JTextField(controller: _message, enabled: !_busy, maxLines: 2, helperText: l10n.charityMessageHelp),
          const SizedBox(height: JSpace.s16),
          CartCard(
            gap: 0,
            padding: JSpace.s16,
            children: [
              JSwitch(
                checked: _proof,
                label: l10n.charityProof,
                onChanged: _busy ? null : (v) => setState(() => _proof = v),
              ),
            ],
          ),
          const SizedBox(height: JSpace.s12),
          CartCard(
            gap: JSpace.s8,
            padding: JSpace.s16,
            children: [
              Row(
                children: [
                  Expanded(child: Text('${c.option.name.of(lang)} × ${c.shares}', style: JText.bodyM)),
                  Text(_price(l10n, c.total), style: JText.labelM),
                ],
              ),
              if (loyalty && points > 0)
                Row(
                  children: [
                    Expanded(
                      child: Text(l10n.charityPointsToEarn, style: JText.caption.copyWith(color: JColors.ink2)),
                    ),
                    Text(l10n.charityPlusPoints(points), style: JText.labelM.copyWith(color: JColors.goldText)),
                  ],
                ),
            ],
          ),
        ],
      ),
      footer: JButton(
        label: l10n.charityPay(_price(l10n, c.total)),
        expand: true,
        loading: _busy,
        onPressed: _busy || !_named ? null : _pay,
      ),
    );
  }
}

String charityIntentionLabel(AppLocalizations l10n, CharityIntention i) => switch (i) {
  CharityIntention.parents => l10n.charityForParents,
  CharityIntention.deceased => l10n.charityForDeceased,
  CharityIntention.gift => l10n.charityForGift,
  CharityIntention.self => l10n.charityForSelf,
};

/// «تمت المساهمة» (Figma 352-34022).
class CharityDoneScreen extends ConsumerWidget {
  const CharityDoneScreen({required this.contribution, super.key});

  final Contribution contribution;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final c = contribution;
    final loyalty = ref.watch(featureOnProvider(Feature.loyalty));
    Widget row(String label, String value) => Row(
      children: [
        Text(label, style: JText.bodyM.copyWith(color: JColors.ink2)),
        const SizedBox(width: JSpace.s12),
        Expanded(
          child: Text(value, style: JText.labelM, textAlign: TextAlign.end),
        ),
      ],
    );
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) => didPop ? null : context.go(Routes.home),
      child: _scaffold(
        context,
        '',
        onBack: () => context.go(Routes.home),
        ListView(
          padding: const EdgeInsets.all(JSpace.s16),
          children: [
            Center(
              child: Container(
                width: 88,
                height: 88,
                alignment: Alignment.center,
                decoration: const BoxDecoration(color: JColors.goldBg, shape: BoxShape.circle),
                child: const Icon(JIcons.checkCircleFill, size: 44, color: JColors.goldText),
              ),
            ),
            const SizedBox(height: JSpace.s16),
            Text(l10n.charityDoneTitle, style: JText.h1, textAlign: TextAlign.center),
            const SizedBox(height: JSpace.s8),
            Text(
              c.batchNumber == null ? c.name.of(lang) : l10n.charityDoneBody(c.name.of(lang), c.batchNumber!),
              style: JText.bodyM.copyWith(color: JColors.ink2),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: JSpace.s16),
            CartCard(
              gap: JSpace.s12,
              padding: JSpace.s16,
              children: [
                row(l10n.charityFor, c.onBehalfOf ?? charityIntentionLabel(l10n, c.intention)),
                const Divider(height: 1, color: JColors.line),
                if (c.slaughterDate case final d?) ...[
                  row(l10n.charitySlaughterDate, _day(context, d)),
                  const Divider(height: 1, color: JColors.line),
                ],
                if (c.distributionArea case final area?) ...[
                  row(l10n.charityDistribution, area.of(lang)),
                  const Divider(height: 1, color: JColors.line),
                ],
                if (c.wantsProof) ...[
                  row(l10n.charityProofLabel, l10n.charityProofValue),
                  const Divider(height: 1, color: JColors.line),
                ],
                row(l10n.charityAmount, _price(l10n, c.amountHalalas)),
              ],
            ),
            if (loyalty && c.pointsEarned > 0) ...[
              const SizedBox(height: JSpace.s12),
              Container(
                padding: const EdgeInsets.all(JSpace.s12),
                decoration: BoxDecoration(color: JColors.goldBg, borderRadius: BorderRadius.circular(JRadius.md)),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(JIcons.starFill, size: 16, color: JColors.goldText),
                    const SizedBox(width: JSpace.s8),
                    Text(l10n.charityEarned(c.pointsEarned), style: JText.labelM),
                  ],
                ),
              ),
            ],
          ],
        ),
        footer: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            JButton(label: l10n.charityMine, expand: true, onPressed: () => context.go(Routes.myCharity)),
            const SizedBox(height: JSpace.s8),
            JButton(
              label: l10n.charityBackHome,
              variant: JButtonVariant.ghost,
              expand: true,
              onPressed: () => context.go(Routes.home),
            ),
          ],
        ),
      ),
    );
  }
}

/// «صدقاتي والتوثيق» (Figma 352-34115; loading 352-40044, empty 352-40142, error 352-40218).
class MyCharityScreen extends ConsumerWidget {
  const MyCharityScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final mine = ref.watch(myContributionsProvider);
    final open = ref.read(urlLauncherProvider);
    final Widget body;
    if (mine.hasError && !mine.hasValue) {
      body = _error(l10n, () => ref.invalidate(myContributionsProvider));
    } else if (mine.value case final m?) {
      body = m.items.isEmpty
          ? Center(
              child: JEmptyState(
                kind: JEmptyStateKind.orders,
                title: l10n.charityMineEmpty,
                body: l10n.charityMineEmptyBody,
                actionLabel: l10n.charityTitle,
                onAction: () => context.push(Routes.charity),
              ),
            )
          : RefreshIndicator(
              onRefresh: () => ref.refresh(myContributionsProvider.future),
              child: ListView(
                padding: const EdgeInsets.all(JSpace.s16),
                physics: const AlwaysScrollableScrollPhysics(),
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: _Stat(value: '${m.items.length}', label: l10n.charityMineCount),
                      ),
                      const SizedBox(width: JSpace.s8),
                      Expanded(
                        child: _Stat(value: formatHalalas(m.totalHalalas), label: l10n.charityCurrency),
                      ),
                      const SizedBox(width: JSpace.s8),
                      Expanded(
                        child: _Stat(value: '${m.familiesServed}', label: l10n.charityMineFamilies),
                      ),
                    ],
                  ),
                  const SizedBox(height: JSpace.s12),
                  for (final c in m.items) ...[
                    CartCard(
                      gap: JSpace.s8,
                      padding: JSpace.s16,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                c.batchNumber == null
                                    ? c.name.of(lang)
                                    : l10n.charityNameBatch(c.name.of(lang), c.batchNumber!),
                                style: JText.h3,
                              ),
                            ),
                            switch (c.status) {
                              ContributionStatus.awaitingSlaughter => JBadge(
                                label: l10n.charityAwaiting,
                                type: JBadgeType.warning,
                              ),
                              ContributionStatus.slaughtered => JBadge(
                                label: l10n.charitySlaughtered,
                                type: JBadgeType.info,
                              ),
                              ContributionStatus.distributed => JBadge(
                                label: l10n.charityDistributed,
                                type: JBadgeType.success,
                              ),
                            },
                          ],
                        ),
                        Text(
                          [
                            l10n.charityShares(c.shares),
                            if (c.onBehalfOf case final who?) l10n.charityOnBehalf(who),
                            if (c.status != ContributionStatus.awaitingSlaughter) _price(l10n, c.amountHalalas),
                          ].join(' · '),
                          style: JText.bodyM.copyWith(color: JColors.ink2),
                        ),
                        if (c.status == ContributionStatus.awaitingSlaughter)
                          Row(
                            children: [
                              const Icon(JIcons.clock, size: 16, color: JColors.ink2),
                              const SizedBox(width: JSpace.s4),
                              Expanded(
                                child: Text(
                                  (c.sharesLeft ?? 0) > 0
                                      ? l10n.charityWaitingShares(c.sharesLeft!)
                                      : l10n.charityWaitingSlaughter,
                                  style: JText.bodyM.copyWith(color: JColors.ink2),
                                ),
                              ),
                            ],
                          ),
                        if (c.videoUrl case final video?)
                          Semantics(
                            button: true,
                            label: l10n.charityWatch,
                            child: GestureDetector(
                              onTap: () => open(Uri.parse(video)),
                              child: Stack(
                                alignment: Alignment.center,
                                children: [
                                  _photo(c.thumbnailUrl, double.infinity, 150, radius: JRadius.md),
                                  Container(
                                    width: 52,
                                    height: 52,
                                    decoration: const BoxDecoration(color: JColors.paper, shape: BoxShape.circle),
                                    child: const Icon(Icons.play_arrow_rounded, size: 30, color: JColors.ember),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        if (c.status == ContributionStatus.distributed && c.distributedAt != null)
                          Row(
                            children: [
                              const Icon(JIcons.check, size: 16, color: JColors.success),
                              const SizedBox(width: JSpace.s4),
                              Expanded(
                                child: Text(
                                  l10n.charityDistributedTo(
                                    c.familiesServed ?? 0,
                                    c.distributionArea?.of(lang) ?? '',
                                    '${c.distributedAt!.toUtc().add(const Duration(hours: 3)).day} '
                                    '${DateFormat('MMMM', lang).format(c.distributedAt!.toUtc().add(const Duration(hours: 3)))}',
                                  ),
                                  style: JText.bodyM.copyWith(color: JColors.ink2),
                                ),
                              ),
                            ],
                          ),
                      ],
                    ),
                    const SizedBox(height: JSpace.s12),
                  ],
                ],
              ),
            );
    } else {
      body = _loading();
    }
    return _scaffold(context, l10n.charityMineTitle, body);
  }
}
