import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «الإبلاغ عن المحادثة» / «الإبلاغ عن الإعلان» (131-44053 and its states, 131-44591). [targetType] is moderation.md's
/// `listing`, `buy_request` or `conversation`. True once the sheet said the
/// report was sent; false when it was closed before that.
Future<bool> showReportSheet(
  BuildContext context,
  WidgetRef ref, {
  required String targetType,
  required String targetId,
}) async {
  var sent = false;
  final direction = Directionality.of(context);
  await showModalBottomSheet<void>(
    context: context,
    useRootNavigator: true, // the listing is inside the tab shell: the scrim covers the tab bar too
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    elevation: 0,
    barrierColor: JColors.scrim.withValues(alpha: 0.55),
    builder: (_) => Directionality(
      textDirection: direction,
      child: _ReportSheet(targetType: targetType, targetId: targetId, onSent: () => sent = true),
    ),
  );
  return sent;
}

class _ReportSheet extends ConsumerStatefulWidget {
  const _ReportSheet({required this.targetType, required this.targetId, required this.onSent});

  final String targetType;
  final String targetId;
  final VoidCallback onSent;

  @override
  ConsumerState<_ReportSheet> createState() => _ReportSheetState();
}

enum _Step { choosing, sending, failed, sent }

class _ReportSheetState extends ConsumerState<_ReportSheet> {
  String? _reason;
  _Step _step = _Step.choosing;
  late Object _error;

  Future<void> _send() async {
    setState(() => _step = _Step.sending);
    try {
      await ref
          .read(chatRepositoryProvider)
          .report(targetType: widget.targetType, targetId: widget.targetId, reason: _reason!);
      if (!mounted) return;
      widget.onSent();
      setState(() => _step = _Step.sent);
    } on Object catch (e) {
      if (!mounted) return;
      setState(() {
        _step = _Step.failed;
        _error = e;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    if (_step == _Step.sent) {
      return JBottomSheet(
        title: l10n.chatReportSentTitle,
        action: JButton(label: l10n.chatReportDone, expand: true, onPressed: () => Navigator.pop(context)),
        child: Column(
          children: [
            Container(
              width: 88,
              height: 88,
              alignment: Alignment.center,
              decoration: const BoxDecoration(color: JColors.sand, shape: BoxShape.circle),
              child: const Icon(JIcons.checkCircleFill, size: 40, color: JColors.success),
            ),
            const SizedBox(height: JSpace.s12),
            Text(
              switch (widget.targetType) {
                'listing' => l10n.chatReportSentListingBody,
                'buy_request' => l10n.chatReportSentRequestBody,
                _ => l10n.chatReportSentBody,
              },
              textAlign: TextAlign.center,
              style: JText.bodyM.copyWith(color: JColors.ink2),
            ),
          ],
        ),
      );
    }
    final sending = _step == _Step.sending;
    return JBottomSheet(
      title: switch (widget.targetType) {
        'listing' => l10n.chatReportListingTitle,
        'buy_request' => l10n.chatReportRequestTitle,
        _ => l10n.chatReportTitle,
      },
      action: JButton(
        label: _step == _Step.failed ? l10n.retry : l10n.chatReportSend,
        expand: true,
        loading: sending,
        onPressed: _reason == null ? null : () => unawaited(_send()),
      ),
      child: Flexible(
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(l10n.chatReportWhy, style: JText.labelM),
              // moderation.md §3.3's codes.
              for (final (code, label) in [
                ('offensive_content', l10n.chatReportOffensive),
                ('fraud', l10n.chatReportFraud),
                ('harassment', l10n.chatReportHarassment),
                ('other', l10n.chatReportOther),
              ]) ...[
                const SizedBox(height: JSpace.s12),
                JRadio(
                  checked: _reason == code,
                  label: label,
                  onTap: () {
                    if (!sending) setState(() => _reason = code);
                  },
                ),
              ],
              if (_step == _Step.failed) ...[
                const SizedBox(height: JSpace.s12),
                JNotice(
                  // Figma's text is about the connection; another refusal says its own reason.
                  ApiError.from(_error).code == ApiError.network ? l10n.chatReportFailed : errorText(context, _error),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
