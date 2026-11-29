package spec

// CellAddressError reports a rejected cell id, word sequence or short code.
type CellAddressError struct {
	Code    string
	Message string
}

func (e *CellAddressError) Error() string {
	return e.Code + ": " + e.Message
}

func fail(code, message string) error {
	return &CellAddressError{Code: code, Message: message}
}
