//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.
enum FeedReportActionEntry {
          /// What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.
      @JsonValue(r'remove_content')
      removeContent(r'remove_content'),
          /// What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.
      @JsonValue(r'warn')
      warn(r'warn'),
          /// What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.
      @JsonValue(r'ban')
      ban(r'ban'),
          /// What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.
      @JsonValue(r'close')
      close(r'close'),
          /// What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.
      @JsonValue(r'dismiss')
      dismiss(r'dismiss'),
          /// What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.
      @JsonValue(r'closed_by_cascade')
      closedByCascade(r'closed_by_cascade'),
          /// What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedReportActionEntry(this.value);

  final String value;

  @override
  String toString() => value;
}
