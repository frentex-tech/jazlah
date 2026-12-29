//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Hosted payment return channel. Omit for the app WebView.
enum PaymentChannel {
          /// Hosted payment return channel. Omit for the app WebView.
      @JsonValue(r'app')
      app(r'app'),
          /// Hosted payment return channel. Omit for the app WebView.
      @JsonValue(r'web')
      web(r'web'),
          /// Hosted payment return channel. Omit for the app WebView.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const PaymentChannel(this.value);

  final String value;

  @override
  String toString() => value;
}
