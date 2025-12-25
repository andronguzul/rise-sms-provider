export class MockServerError extends Error {
  error: string;
  status: number;

  constructor(status: number, error: string, message?: string) {
    super(message);
    this.status = status;
    this.error = error;
  }
}

export class BadGatewayError extends MockServerError {
  constructor() {
    super(502, 'bad_gateway', 'Unfortunately SMS providers are unavailable now. Please try again later.');
  }
}
