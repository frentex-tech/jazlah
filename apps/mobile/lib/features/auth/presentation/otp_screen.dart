import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/domain/otp_challenge.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/auth/presentation/widgets/auth_parts.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Login/OTP (Figma 123-3227 default, 123-3316 filled, 123-3435 error, 123-3555 loading).
/// With [reauth], it confirms a recent sign-in before deleting the account and pops `true`.
class OtpScreen extends ConsumerStatefulWidget {
  const OtpScreen({required this.challenge, this.reauth = false, this.next, super.key});

  final OtpChallenge challenge;
  final bool reauth;

  /// The deep link that led to sign-in, opened afterwards instead of home.
  final String? next;

  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  final _controller = TextEditingController();
  late OtpChallenge _challenge = widget.challenge;
  Timer? _timer;
  late int _secondsLeft;
  String? _error;
  bool _loading = false;
  bool _resending = false;

  /// RATE_LIMITED on verify: confirm stays off until Retry-After.
  Timer? _wait;

  @override
  void initState() {
    super.initState();
    _startCountdown();
    _controller.addListener(() {
      if (_error != null && _controller.text.length < _challenge.codeLength) setState(() => _error = null);
    });
    if (_challenge.devCode != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) => unawaited(_maybeShowDevCode()));
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _wait?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _startCountdown() {
    _timer?.cancel();
    _secondsLeft = _challenge.resendAfter.inSeconds;
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      setState(() => _secondsLeft--);
      if (_secondsLeft <= 0) t.cancel();
    });
  }

  String get _clock {
    final s = _secondsLeft.clamp(0, 5999);
    return '${(s ~/ 60).toString().padLeft(2, '0')}:${(s % 60).toString().padLeft(2, '0')}';
  }

  Future<void> _verify() async {
    final code = _controller.text;
    if (code.length != _challenge.codeLength || _loading || _wait != null) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final complete = await ref.read(authRepositoryProvider).verify(_challenge.phone, code);
      if (!mounted) return;
      // The keyboard must not follow the user past sign-in: release it before the navigation.
      FocusManager.instance.primaryFocus?.unfocus();
      if (widget.reauth) return context.pop(true);
      unawaited(ref.read(sessionProvider.notifier).signedIn());
      final next = widget.next;
      if (!complete) return context.go(Routes.completeProfile);
      context.go(Routes.home);
      // Home stays under the page the sign-in came from, so system back lands there instead of leaving the app.
      final path = next == null ? null : Uri.parse(next).path;
      if (path != null && path != '/' && path != Routes.home) unawaited(context.push(next!));
    } on ApiError catch (e) {
      if (!mounted) return;
      final l10n = AppLocalizations.of(context);
      setState(() {
        _error = switch (e.code) {
          'OTP_INVALID' => l10n.otpInvalid,
          'OTP_EXPIRED' => l10n.otpExpired,
          _ => errorText(context, e),
        };
        if (e.code == 'OTP_EXPIRED') _secondsLeft = 0;
        if (e.retryAfter != null) {
          _wait?.cancel();
          _wait = Timer(e.retryAfter!, () => setState(() => _wait = null));
        }
      });
      // A wrong code stays visible in red (Figma 123-3435) until edited; an expired one is cleared.
      if (e.code == 'OTP_EXPIRED') _controller.clear();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _resend() async {
    if (_resending) return;
    setState(() => _resending = true);
    try {
      final next = await ref.read(authRepositoryProvider).requestCode(_challenge.phone);
      if (!mounted) return;
      setState(() {
        _challenge = next;
        _error = null;
      });
      _controller.clear();
      _startCountdown();
      unawaited(_maybeShowDevCode());
    } on ApiError catch (e) {
      if (!mounted) return;
      if (e.retryAfter != null) setState(() => _startCountdownFrom(e.retryAfter!));
      showJToast(context, message: errorText(context, e), kind: JToastKind.error);
    } finally {
      if (mounted) setState(() => _resending = false);
    }
  }

  void _startCountdownFrom(Duration wait) {
    _challenge = OtpChallenge(phone: _challenge.phone, resendAfter: wait, codeLength: _challenge.codeLength);
    _startCountdown();
  }

  Future<void> _maybeShowDevCode() async {
    final code = _challenge.devCode;
    if (code == null || code.isEmpty || !mounted) return;
    final l10n = AppLocalizations.of(context);
    final useCode = await showJBottomSheet<bool>(
      context,
      title: l10n.otpDevCodeTitle,
      builder: (sheetContext) => _DevCodeSheetBody(code: code, onUse: () => Navigator.of(sheetContext).pop(true)),
    );
    if (useCode != true || !mounted) return;
    _controller.text = code;
    unawaited(_verify());
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final p = _challenge.phone;
    // LTR isolate so the number reads correctly inside Arabic text.
    final phone = '\u2066+966 ${p.substring(0, 2)} ${p.substring(2, 5)} ${p.substring(5)}\u2069';
    final canResend = _secondsLeft <= 0;
    return Scaffold(
      body: Column(
        children: [
          AuthHero(height: 196, emblemSize: const Size(106, 104), onBack: () => context.pop()),
          Expanded(
            child: PinnedBottomBody(
              bottom: ListenableBuilder(
                listenable: _controller,
                builder: (context, _) => JButton(
                  label: l10n.confirm,
                  onPressed: (_controller.text.length == _challenge.codeLength || _loading) && _wait == null
                      ? _verify
                      : null,
                  loading: _loading,
                  expand: true,
                ),
              ),
              children: [
                TitleBlock(
                  title: l10n.otpTitle,
                  subtitle: widget.reauth
                      ? '${l10n.otpReauthNotice}\n${l10n.otpSubtitle(_challenge.codeLength, phone)}'
                      : l10n.otpSubtitle(_challenge.codeLength, phone),
                ),
                // Figma's field is 280 wide for 4 cells; 6 cells take the full width so they stay large.
                JOtpField(
                  length: _challenge.codeLength,
                  controller: _controller,
                  autofocus: true,
                  semanticLabel: l10n.otpFieldLabel,
                  errorText: _error,
                  onCompleted: (_) => _verify(),
                ),
                Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: JButton(
                    label: canResend ? l10n.otpResend : l10n.otpResendIn(_clock),
                    onPressed: canResend && !_loading && !_resending ? _resend : null,
                    variant: JButtonVariant.ghost,
                    size: JButtonSize.s,
                  ),
                ),
                const TrustRow(),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DevCodeSheetBody extends StatefulWidget {
  const _DevCodeSheetBody({required this.code, required this.onUse});

  final String code;
  final VoidCallback onUse;

  @override
  State<_DevCodeSheetBody> createState() => _DevCodeSheetBodyState();
}

class _DevCodeSheetBodyState extends State<_DevCodeSheetBody> {
  bool _copied = false;

  Future<void> _copy() async {
    await Clipboard.setData(ClipboardData(text: widget.code));
    if (!mounted) return;
    setState(() => _copied = true);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.symmetric(vertical: JSpace.s20, horizontal: JSpace.s16),
          decoration: BoxDecoration(
            color: JColors.bg,
            borderRadius: BorderRadius.circular(JRadius.md),
            border: Border.all(color: JColors.line),
          ),
          child: Directionality(
            textDirection: TextDirection.ltr,
            child: Text(
              widget.code,
              textAlign: TextAlign.center,
              style: JText.h1.copyWith(color: JColors.brand, letterSpacing: 8),
            ),
          ),
        ),
        const SizedBox(height: JSpace.s20),
        JButton(
          label: _copied ? l10n.otpDevCodeCopied : l10n.otpDevCodeCopy,
          variant: JButtonVariant.secondary,
          expand: true,
          onPressed: _copy,
        ),
        const SizedBox(height: JSpace.s12),
        JButton(label: l10n.otpDevCodeUse, expand: true, onPressed: widget.onUse),
      ],
    );
  }
}
