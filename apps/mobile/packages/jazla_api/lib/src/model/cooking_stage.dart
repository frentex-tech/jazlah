//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.
enum CookingStage {
          /// The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.
      @JsonValue(r'preparing')
      preparing(r'preparing'),
          /// The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.
      @JsonValue(r'at_kitchen')
      atKitchen(r'at_kitchen'),
          /// The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.
      @JsonValue(r'cooking')
      cooking(r'cooking'),
          /// The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.
      @JsonValue(r'ready')
      ready(r'ready'),
          /// The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.
      @JsonValue(r'on_the_way')
      onTheWay(r'on_the_way'),
          /// The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.
      @JsonValue(r'cancelled')
      cancelled(r'cancelled'),
          /// The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const CookingStage(this.value);

  final String value;

  @override
  String toString() => value;
}
