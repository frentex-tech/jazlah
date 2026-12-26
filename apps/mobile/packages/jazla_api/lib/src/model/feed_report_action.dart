//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The actions valid now; an open report always has `dismiss` or `close`, a closed one none.
enum FeedReportAction {
          /// The actions valid now; an open report always has `dismiss` or `close`, a closed one none.
      @JsonValue(r'remove_content')
      removeContent(r'remove_content'),
          /// The actions valid now; an open report always has `dismiss` or `close`, a closed one none.
      @JsonValue(r'warn')
      warn(r'warn'),
          /// The actions valid now; an open report always has `dismiss` or `close`, a closed one none.
      @JsonValue(r'ban')
      ban(r'ban'),
          /// The actions valid now; an open report always has `dismiss` or `close`, a closed one none.
      @JsonValue(r'close')
      close(r'close'),
          /// The actions valid now; an open report always has `dismiss` or `close`, a closed one none.
      @JsonValue(r'dismiss')
      dismiss(r'dismiss'),
          /// The actions valid now; an open report always has `dismiss` or `close`, a closed one none.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedReportAction(this.value);

  final String value;

  @override
  String toString() => value;
}
