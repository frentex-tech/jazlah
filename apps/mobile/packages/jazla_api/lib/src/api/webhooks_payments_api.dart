//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'dart:async';

// ignore: unused_import
import 'dart:convert';
import 'package:jazla_api/src/deserialize.dart';
import 'package:dio/dio.dart';

import 'package:jazla_api/src/model/error_response_dto.dart';
import 'package:jazla_api/src/model/payment_webhook_ack_response_dto.dart';

class WebhooksPaymentsApi {

  final Dio _dio;

  const WebhooksPaymentsApi(this._dio);

  /// Return the browser to the reserved animal result
  /// Redirects to the configured localized reserved animal result page. The customer checks the animal through the authenticated API. Provider return fields are ignored.
  ///
  /// Parameters:
  /// * [provider] - Hosted payment provider.
  /// * [animalId] - The reserved animal, for the authenticated lookup.
  /// * [locale] - Storefront language. Falls back to Arabic.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> webhooksGetAnimalDepositReturn({ 
    required String provider,
    required String animalId,
    required String locale,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/webhooks/payments/{provider}/return/animal/{animalId}/web/{locale}'.replaceAll('{' r'provider' '}', provider.toString()).replaceAll('{' r'animalId' '}', animalId.toString()).replaceAll('{' r'locale' '}', locale.toString());
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// Return the browser to charity result
  /// Redirects to the configured localized charity result page. The customer must check the contribution through the authenticated API. Provider return fields are ignored.
  ///
  /// Parameters:
  /// * [provider] - Hosted payment provider.
  /// * [contributionId] - Charity contribution identifier for authenticated lookup.
  /// * [locale] - Storefront language. Falls back to Arabic.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> webhooksGetCharityPaymentReturn({ 
    required String provider,
    required String contributionId,
    required String locale,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/webhooks/payments/{provider}/return/charity/{contributionId}/web/{locale}'.replaceAll('{' r'provider' '}', provider.toString()).replaceAll('{' r'contributionId' '}', contributionId.toString()).replaceAll('{' r'locale' '}', locale.toString());
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// Return the browser to checkout
  /// Redirects to the configured localized result page. The customer must check the order through the authenticated API. Provider return fields are ignored.
  ///
  /// Parameters:
  /// * [orderId] - Order identifier for authenticated lookup.
  /// * [locale] - Storefront language. Falls back to Arabic.
  /// * [provider] - Hosted payment provider.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> webhooksGetPaymentReturn({ 
    required String orderId,
    required String locale,
    required String provider,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/webhooks/payments/{provider}/return/{orderId}/web/{locale}'.replaceAll('{' r'orderId' '}', orderId.toString()).replaceAll('{' r'locale' '}', locale.toString()).replaceAll('{' r'provider' '}', provider.toString());
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// Return the browser to the visit booking result
  /// Redirects to the configured localized visit result page. The customer checks the booking through the authenticated API. Provider return fields are ignored.
  ///
  /// Parameters:
  /// * [provider] - Hosted payment provider.
  /// * [bookingId] - The visit booking, for the authenticated lookup.
  /// * [locale] - Storefront language. Falls back to Arabic.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> webhooksGetVisitPaymentReturn({ 
    required String provider,
    required String bookingId,
    required String locale,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/webhooks/payments/{provider}/return/visit/{bookingId}/web/{locale}'.replaceAll('{' r'provider' '}', provider.toString()).replaceAll('{' r'bookingId' '}', bookingId.toString()).replaceAll('{' r'locale' '}', locale.toString());
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// Return the browser to the reserved animal result
  /// Redirects to the configured localized reserved animal result page. The customer checks the animal through the authenticated API. Provider return fields are ignored.
  ///
  /// Parameters:
  /// * [provider] - Hosted payment provider.
  /// * [animalId] - The reserved animal, for the authenticated lookup.
  /// * [locale] - Storefront language. Falls back to Arabic.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> webhooksPostAnimalDepositReturn({ 
    required String provider,
    required String animalId,
    required String locale,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/webhooks/payments/{provider}/return/animal/{animalId}/web/{locale}'.replaceAll('{' r'provider' '}', provider.toString()).replaceAll('{' r'animalId' '}', animalId.toString()).replaceAll('{' r'locale' '}', locale.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// Return the browser to charity result
  /// Redirects to the configured localized charity result page. The customer must check the contribution through the authenticated API. Provider return fields are ignored.
  ///
  /// Parameters:
  /// * [provider] - Hosted payment provider.
  /// * [contributionId] - Charity contribution identifier for authenticated lookup.
  /// * [locale] - Storefront language. Falls back to Arabic.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> webhooksPostCharityPaymentReturn({ 
    required String provider,
    required String contributionId,
    required String locale,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/webhooks/payments/{provider}/return/charity/{contributionId}/web/{locale}'.replaceAll('{' r'provider' '}', provider.toString()).replaceAll('{' r'contributionId' '}', contributionId.toString()).replaceAll('{' r'locale' '}', locale.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// Return the browser to checkout
  /// Redirects to the configured localized result page. The customer must check the order through the authenticated API. Provider return fields are ignored.
  ///
  /// Parameters:
  /// * [orderId] - Order identifier for authenticated lookup.
  /// * [locale] - Storefront language. Falls back to Arabic.
  /// * [provider] - Hosted payment provider.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> webhooksPostPaymentReturn({ 
    required String orderId,
    required String locale,
    required String provider,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/webhooks/payments/{provider}/return/{orderId}/web/{locale}'.replaceAll('{' r'orderId' '}', orderId.toString()).replaceAll('{' r'locale' '}', locale.toString()).replaceAll('{' r'provider' '}', provider.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// Return the browser to the visit booking result
  /// Redirects to the configured localized visit result page. The customer checks the booking through the authenticated API. Provider return fields are ignored.
  ///
  /// Parameters:
  /// * [provider] - Hosted payment provider.
  /// * [bookingId] - The visit booking, for the authenticated lookup.
  /// * [locale] - Storefront language. Falls back to Arabic.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> webhooksPostVisitPaymentReturn({ 
    required String provider,
    required String bookingId,
    required String locale,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/webhooks/payments/{provider}/return/visit/{bookingId}/web/{locale}'.replaceAll('{' r'provider' '}', provider.toString()).replaceAll('{' r'bookingId' '}', bookingId.toString()).replaceAll('{' r'locale' '}', locale.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// A payment provider’s event
  /// Called by the payment provider. A verified capture confirms its order. A capture on an order already paid or cancelled is refunded in full and alerted. UNAUTHORIZED for a missing or wrong signature; NOT_FOUND for an unknown provider or attempt. The body is the provider’s own.
  ///
  /// Parameters:
  /// * [provider] - The provider’s name in our configuration, lower case (`fake` on staging).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [PaymentWebhookAckResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<PaymentWebhookAckResponseDto>> webhooksReceivePaymentEvent({ 
    required String provider,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/webhooks/payments/{provider}'.replaceAll('{' r'provider' '}', provider.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    PaymentWebhookAckResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<PaymentWebhookAckResponseDto, PaymentWebhookAckResponseDto>(rawData, 'PaymentWebhookAckResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<PaymentWebhookAckResponseDto>(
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
