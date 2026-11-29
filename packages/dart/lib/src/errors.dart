class CellAddressException implements Exception {
  const CellAddressException(this.code, this.message);

  final String code;
  final String message;

  @override
  String toString() => '$code: $message';
}
