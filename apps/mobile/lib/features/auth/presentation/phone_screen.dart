import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/config/site_links.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/domain/otp_challenge.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/auth/presentation/widgets/auth_parts.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Login/Phone (Figma 123-2794 default, 123-3110 filled, 123-2879 error, 123-2994 loading).
class PhoneScreen extends ConsumerStatefulWidget {
  const PhoneScreen({super.key});

  @override
  ConsumerState<PhoneScreen> createState() => _PhoneScreenState();
}

class _PhoneScreenState extends ConsumerState<PhoneScreen> {
  final _controller = TextEditingController();
  String _digits = '';
  bool _invalid = false;
  bool _loading = false;

  /// RATE_LIMITED: no new code before Retry-After (errors.md, "Wait").
  Timer? _wait;

  @override
  void dispose() {
    _wait?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _onChanged(String digits) => setState(() {
    _digits = digits;
    // A full number that is not a Saudi mobile is wrong at once; a short one only when submitted.
    _invalid = digits.length == 9 && !isValidSaudiMobile(digits);
  });

  Future<void> _submit() async {
    if (!isValidSaudiMobile(_digits)) return setState(() => _invalid = true);
    setState(() => _loading = true);
    try {
      final challenge = await ref.read(authRepositoryProvider).requestCode(_digits);
      if (!mounted) return;
      // The code screen opens its own field: this one must not keep the keyboard.
      FocusManager.instance.primaryFocus?.unfocus();
      final from = safeNext(GoRouterState.of(context).uri.queryParameters['from']);
      await context.push(
        from == null ? Routes.otp : '${Routes.otp}?from=${Uri.encodeComponent(from)}',
        extra: challenge,
      );
    } on ApiError catch (e) {
      if (!mounted) return;
      if (e.code == 'VALIDATION_FAILED' && e.invalidFields.contains('phone')) {
        setState(() => _invalid = true);
      } else {
        if (e.retryAfter != null) {
          setState(() => _wait = Timer(e.retryAfter!, () => setState(() => _wait = null)));
        }
        showJToast(context, message: errorText(context, e), kind: JToastKind.error);
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final valid = isValidSaudiMobile(_digits);
    return Scaffold(
      body: Column(
        children: [
          // A guest who chose to sign in goes back; anyone else (first start, after signing out) can still
          // browse as a guest instead of signing in (App Review 5.1.1(v): no forced login to browse).
          AuthHero(
            height: 256,
            emblemSize: const Size(153, 150),
            showLanguage: true,
            onBackOverlay: context.canPop()
                ? () => context.pop()
                : () => ref.read(sessionProvider.notifier).continueAsGuest(),
          ),
          Expanded(
            child: PinnedBottomBody(
              bottom: JButton(
                label: l10n.sendCode,
                onPressed: (valid || _loading) && _wait == null ? _submit : null,
                loading: _loading,
                expand: true,
              ),
              children: [
                TitleBlock(title: l10n.phoneTitle, subtitle: l10n.phoneSubtitle),
                JPhoneField(
                  controller: _controller,
                  label: l10n.phoneLabel,
                  helperText: l10n.phoneHint,
                  errorText: _invalid ? l10n.phoneInvalid : null,
                  onChanged: _onChanged,
                  onSubmitted: (_) => _submit(),
                ),
                const TrustRow(),
                // Figma shows the terms line only in the empty default state.
                if (_controller.text.isEmpty && !_invalid && !_loading)
                  _TermsNotice(open: (page) => ref.read(urlLauncherProvider)(sitePage(page, l10n.localeName))),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// The terms line with «terms» and «privacy» as links to the public pages.
class _TermsNotice extends StatelessWidget {
  const _TermsNotice({required this.open});

  final void Function(String page) open;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final style = JText.bodyM.copyWith(color: JColors.ink2);
    InlineSpan link(String label, String page) => WidgetSpan(
      alignment: PlaceholderAlignment.baseline,
      baseline: TextBaseline.alphabetic,
      child: Semantics(
        link: true,
        child: GestureDetector(
          onTap: () => open(page),
          child: Text(
            label,
            style: style.copyWith(color: JColors.brand, decoration: TextDecoration.underline),
          ),
        ),
      ),
    );
    // Placeholders keep each language's word order; the markers are split back out into links.
    final parts = l10n.termsNotice('\u0000terms\u0000', '\u0000privacy\u0000').split('\u0000');
    return Text.rich(
      TextSpan(
        style: style,
        children: [
          for (final (i, part) in parts.indexed)
            switch (part) {
              'terms' when i.isOdd => link(l10n.termsLink, 'terms'),
              'privacy' when i.isOdd => link(l10n.privacyLink, 'privacy'),
              _ => TextSpan(text: part),
            },
        ],
      ),
    );
  }
}
