//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Why the caller can’t send (chat.md §2.1), the first of this order; null when they can.
enum ConversationReadOnlyReason {
          /// Why the caller can’t send (chat.md §2.1), the first of this order; null when they can.
      @JsonValue(r'blocked_by_me')
      blockedByMe(r'blocked_by_me'),
          /// Why the caller can’t send (chat.md §2.1), the first of this order; null when they can.
      @JsonValue(r'feed_banned')
      feedBanned(r'feed_banned'),
          /// Why the caller can’t send (chat.md §2.1), the first of this order; null when they can.
      @JsonValue(r'blocked_me')
      blockedMe(r'blocked_me'),
          /// Why the caller can’t send (chat.md §2.1), the first of this order; null when they can.
      @JsonValue(r'counterpart_deactivated')
      counterpartDeactivated(r'counterpart_deactivated'),
          /// Why the caller can’t send (chat.md §2.1), the first of this order; null when they can.
      @JsonValue(r'context_unavailable')
      contextUnavailable(r'context_unavailable'),
          /// Why the caller can’t send (chat.md §2.1), the first of this order; null when they can.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ConversationReadOnlyReason(this.value);

  final String value;

  @override
  String toString() => value;
}
