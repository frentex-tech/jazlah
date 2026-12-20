//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `pre`: a new story waits for an admin before it shows (tell the author it is under review). `post`: it shows at once and an admin may hide it later. Jazlah’s own stories always show at once.
enum StoryModeration {
          /// `pre`: a new story waits for an admin before it shows (tell the author it is under review). `post`: it shows at once and an admin may hide it later. Jazlah’s own stories always show at once.
      @JsonValue(r'pre')
      pre(r'pre'),
          /// `pre`: a new story waits for an admin before it shows (tell the author it is under review). `post`: it shows at once and an admin may hide it later. Jazlah’s own stories always show at once.
      @JsonValue(r'post')
      post(r'post'),
          /// `pre`: a new story waits for an admin before it shows (tell the author it is under review). `post`: it shows at once and an admin may hide it later. Jazlah’s own stories always show at once.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const StoryModeration(this.value);

  final String value;

  @override
  String toString() => value;
}
