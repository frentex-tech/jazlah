//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'dart:async';

// ignore: unused_import
import 'dart:convert';
import 'package:jazla_api/src/deserialize.dart';
import 'package:dio/dio.dart';

import 'package:jazla_api/src/model/create_payment_dto.dart';
import 'package:jazla_api/src/model/error_response_dto.dart';
import 'package:jazla_api/src/model/order_with_payment_response_dto.dart';
import 'package:jazla_api/src/model/payment_method_list_response_dto.dart';
import 'package:jazla_api/src/model/place_order_dto.dart';

class CustomerCheckoutApi {

  final Dio _dio;

  const CustomerCheckoutApi(this._dio);

  /// Pay an unpaid order again
  /// Creates or resumes a mada or card attempt for a pending order. A different method while an attempt is open gives PAYMENT_IN_PROGRESS. After 10 minutes the provider is checked before a new attempt. Expired or closed orders give ORDER_NOT_PAYABLE.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [idempotencyKey] - Reuse this UUID with the same body to resume an attempt. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or invalid UUID gives VALIDATION_FAILED.
  /// * [createPaymentDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OrderWithPaymentResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OrderWithPaymentResponseDto>> customerCreateOrderPayment({ 
    required String id,
    required String idempotencyKey,
    required CreatePaymentDto createPaymentDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/orders/{id}/payments'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(createPaymentDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OrderWithPaymentResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OrderWithPaymentResponseDto, OrderWithPaymentResponseDto>(rawData, 'OrderWithPaymentResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OrderWithPaymentResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// How I can pay
  /// Lists available methods for the cart, or for an unpaid order when orderId is supplied. Mada and card require a configured provider. Never &#x60;cod&#x60; for an Eid al-Adha cart (#131). While the wallet is on: its balance, and for the cart &#x60;wallet&#x60; (unavailable with INSUFFICIENT_BALANCE below the total); off: a balance of 0 and no &#x60;wallet&#x60;. An empty cart is not an error (#1060): the online methods, the wallet judged against 0, &#x60;totalHalalas: 0&#x60; and never &#x60;cod&#x60;, for paying a visit fee, an animal deposit or Sahm Al-Khair. NOT_FOUND for an unknown order and ORDER_NOT_PAYABLE for a closed order.
  ///
  /// Parameters:
  /// * [orderId] - An unpaid order of the customer (UUID), to pay again; left out: the cart.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [PaymentMethodListResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<PaymentMethodListResponseDto>> customerListPaymentMethods({ 
    String? orderId,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/checkout/payment-methods';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      if (orderId != null) r'orderId': orderId,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    PaymentMethodListResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<PaymentMethodListResponseDto, PaymentMethodListResponseDto>(rawData, 'PaymentMethodListResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<PaymentMethodListResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Place my order
  /// Checks the cart and reserves the day. Cash on delivery follows the configured confirmation rule. Mada and card create a pending order and return a hosted payment action when available. Unpaid orders expire after 15 minutes, and a wallet part comes back when the online part fails or the order expires. &#x60;wallet&#x60; pays the whole total and confirms the order at once; &#x60;walletAmountHalalas&#x60; pays part beside another method. While the wallet is off, a wallet part is FEATURE_DISABLED (&#x60;details.feature&#x60; &#x60;wallet&#x60;) and &#x60;wallet&#x60; is PAYMENT_METHOD_NOT_AVAILABLE. Coupon discounts are included in the order total. An Eid al-Adha cart (#131) reserves its carcasses (the Adha quantities) in the cart’s slot instead of the day, after the same checks as PATCH /v1/customer/cart/fulfilment (ADHA_SLOT_REQUIRED, ADHA_CUT_NOT_ALLOWED, ADHA_COOKING_NOT_ALLOWED, DAY_NOT_AVAILABLE, DAY_FULL with &#x60;details.slotId&#x60; and &#x60;details.remaining&#x60;, also when another order took the last carcass); &#x60;cod&#x60; is never allowed for it (PAYMENT_METHOD_NOT_AVAILABLE).
  ///
  /// Parameters:
  /// * [idempotencyKey] - Reuse this UUID with the same body to resume an attempt. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or invalid UUID gives VALIDATION_FAILED.
  /// * [placeOrderDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OrderWithPaymentResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OrderWithPaymentResponseDto>> customerPlaceOrder({ 
    required String idempotencyKey,
    required PlaceOrderDto placeOrderDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/orders';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(placeOrderDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OrderWithPaymentResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OrderWithPaymentResponseDto, OrderWithPaymentResponseDto>(rawData, 'OrderWithPaymentResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OrderWithPaymentResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

}
