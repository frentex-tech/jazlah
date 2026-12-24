import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_link.dart';
import 'package:jazlah/features/cms/presentation/cms_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The clock the guest frequency rule reads; a seam for tests.
final cmsClockProvider = Provider<DateTime Function()>((ref) => DateTime.now);

String _shownKey(String id) => 'cms.popup.$id';

/// The guest pop-ups not due on this device are dropped (a customer's come filtered by the API).
List<CmsPopup> duePopups(List<CmsPopup> popups, Prefs prefs, DateTime now) => [
  for (final p in popups)
    if (popupDue(p.frequency, DateTime.tryParse(prefs.getString(_shownKey(p.id)) ?? ''), now)) p,
];

/// Shows the first due pop-up once per app run, when `content` is on and the session is known. A customer's is
/// marked seen on the API; a guest's is remembered on the device.
class CmsPopupGate extends ConsumerStatefulWidget {
  const CmsPopupGate({required this.child, super.key});

  final Widget child;

  @override
  ConsumerState<CmsPopupGate> createState() => _CmsPopupGateState();
}

/// Once per app run, across rebuilds and tab switches.
bool _shownThisRun = false;

@visibleForTesting
void resetCmsPopupRun() => _shownThisRun = false;

class _CmsPopupGateState extends ConsumerState<CmsPopupGate> {
  Future<void> _maybeShow(SessionStatus session) async {
    if (_shownThisRun || session == SessionStatus.unknown || !ref.read(featureOnProvider(Feature.content))) return;
    _shownThisRun = true;
    final signedIn = session == SessionStatus.signedIn;
    final repo = ref.read(cmsRepositoryProvider);
    final prefs = ref.read(prefsProvider);
    final now = ref.read(cmsClockProvider)();
    final occasions = ref.read(featureOnProvider(Feature.occasions));
    try {
      final all = withoutOffLinks(
        await repo.popups(signedIn: signedIn),
        (p) => p.link,
        occasions: occasions,
      );
      final due = signedIn ? all : duePopups(all, prefs, now);
      if (due.isEmpty || !mounted) return;
      final popup = due.first;
      if (signedIn) {
        unawaited(repo.seen(popup.id).catchError((_) {}));
      } else {
        await prefs.setString(_shownKey(popup.id), now.toUtc().toIso8601String());
      }
      if (!mounted) return;
      await showCmsPopup(context, popup, onOpen: (link) => openCmsLink(context, ref, link));
    } on Object {
      // No pop-up this time (offline, or `content` turned off meanwhile).
    }
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final on = ref.watch(featureOnProvider(Feature.content));
    if (on && !_shownThisRun && session != SessionStatus.unknown) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) unawaited(_maybeShow(session));
      });
    }
    return widget.child;
  }
}

/// The pop-up card over the scrim: optional image, title, body, the link's button and a close button.
Future<void> showCmsPopup(BuildContext context, CmsPopup popup, {required ValueChanged<CmsLink> onOpen}) {
  final direction = Directionality.of(context);
  return showDialog<void>(
    context: context,
    barrierColor: JColors.scrim.withValues(alpha: 0.55),
    builder: (dialog) => Directionality(
      textDirection: direction,
      child: Center(
        child: _PopupCard(
          popup: popup,
          onClose: () => Navigator.of(dialog).pop(),
          onOpen: popup.link == null
              ? null
              : () {
                  Navigator.of(dialog).pop();
                  onOpen(popup.link!);
                },
        ),
      ),
    ),
  );
}

class _PopupCard extends StatelessWidget {
  const _PopupCard({required this.popup, required this.onClose, this.onOpen});

  final CmsPopup popup;
  final VoidCallback onClose;
  final VoidCallback? onOpen;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    return Material(
      type: MaterialType.transparency,
      child: Container(
        width: 320,
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.8),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: JColors.paper,
          borderRadius: BorderRadius.circular(JRadius.lg),
          border: Border.all(color: JColors.line),
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (popup.imageUrl != null) SizedBox(height: 160, child: CatalogImage(popup.imageUrl)),
              Padding(
                padding: const EdgeInsets.all(JSpace.s24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(popup.title.of(lang), style: JText.h2),
                    const SizedBox(height: JSpace.s12),
                    Text(popup.body.of(lang), style: JText.bodyM.copyWith(color: JColors.ink2)),
                    const SizedBox(height: JSpace.s16),
                    if (onOpen != null) ...[
                      JButton(label: l10n.cmsPopupOpen, expand: true, onPressed: onOpen),
                      const SizedBox(height: JSpace.s8),
                    ],
                    JButton(
                      label: l10n.storiesClose,
                      expand: true,
                      variant: onOpen == null ? JButtonVariant.primary : JButtonVariant.secondary,
                      onPressed: onClose,
                    ),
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
