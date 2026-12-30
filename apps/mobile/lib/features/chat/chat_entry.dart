import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';

/// Opens the customer's conversation about a listing (`feed_listing`) or a buy request (`feed_buy_request`), making it
/// if there is none (chat.md §5.1). A guest signs in first; a refusal shows as a toast. Completes once the chat is
/// open or refused, so the caller's button can show its loading state meanwhile.
Future<void> openConversation(
  BuildContext context,
  WidgetRef ref, {
  required String contextType,
  required String contextId,
}) async {
  if (ref.read(sessionProvider) != SessionStatus.signedIn) {
    final here = GoRouterState.of(context).uri.toString();
    unawaited(context.push('${Routes.phone}?from=${Uri.encodeComponent(here)}'));
    return;
  }
  final type = ChatContextType.values.firstWhere((t) => t.code == contextType);
  try {
    final c = await ref.read(chatRepositoryProvider).open(type, contextId);
    if (context.mounted) unawaited(context.push(Routes.chat(c.id), extra: c.counterpartName));
  } on Object catch (e) {
    if (context.mounted) showJToast(context, message: errorText(context, e), kind: JToastKind.error);
  }
}

/// Unblocks a user from outside their chat (the listing's page), and re-reads the chats that may show the block. Throws
/// when refused or offline, for the caller to say so; the caller re-reads its own page.
Future<void> unblockUser(WidgetRef ref, String userId) async {
  final app = ProviderScope.containerOf(ref.context, listen: false); // the page may close meanwhile
  await ref.read(chatRepositoryProvider).unblock(userId);
  app
    ..invalidate(conversationsProvider)
    ..invalidate(chatProvider)
    ..read(chatBlocksChangedProvider.notifier).fire();
}

/// Opens an already-created conversation by id (e.g. from feed buy-request respond) without a second open call.
void openChatById(BuildContext context, String conversationId, {String? counterpartName}) =>
    unawaited(context.push(Routes.chat(conversationId), extra: counterpartName));

/// The conversations the sellers opened about my buy request.
void openRequestChats(BuildContext context, String requestId) =>
    unawaited(context.push(Routes.requestChats(requestId)));
