export type ReservePhoneNumberREQ = {
  Body: {
    country: string;
    platform: string;
  };
};

export type GetSmsCodeREQ = {
  Querystring: {
    orderId: string;
  };
};

export type MockServerErrorRES = {
  error: string;
  message?: string;
};

export type ReservePhoneNumberMockServerRES = {
  phone: string;
  orderId: string;
};

export type ReservePhoneNumberRES = ReservePhoneNumberMockServerRES & {
  provider: string;
};

export type GetSmsMockServerRES = {
  sms: string;
};
