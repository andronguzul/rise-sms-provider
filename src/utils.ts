import axios, { AxiosError } from 'axios';
import { FastifyReply } from 'fastify';
import { BadGatewayError, MockServerError } from './errors';
import { GetSmsMockServerRES, MockServerErrorRES, ReservePhoneNumberMockServerRES, ReservePhoneNumberRES } from './types';

const mockServerUrl = process.env.MOCK_SERVER_URL || 'http://localhost:3000';
const requestTimeout = process.env.REQUEST_TIMEOUT ? parseInt(process.env.REQUEST_TIMEOUT) : 5000;
const maxRetryCount = process.env.MAX_RETRY_COUNT ? parseInt(process.env.MAX_RETRY_COUNT) : 5;
const availableProviders = ['pisanio', 'grumio', 'florizel'];

export async function getSmsCode(orderId: string, provider: string, retryDelay = 1000): Promise<GetSmsMockServerRES> {
  console.log('Fetching SMS code...');

  try {
    const url = `${mockServerUrl}/${provider}/sms?orderId=${orderId}`;
    const res = await axios.get(url, {
      timeout: requestTimeout,
    });

    if (res.status === 204) {
      console.log('No SMS yet');
      return retryRequest(retryDelay, () => getSmsCode(orderId, provider, retryDelay * 2));
    }

    const data: GetSmsMockServerRES = res.data;
    return data;
  } catch (e) {
    if (e instanceof AxiosError) {
      logRequestErrorInfo(e);
      return retryRequest(retryDelay, () => getSmsCode(orderId, provider, retryDelay * 2));
    } else {
      throw e;
    }
  }
}

export async function reservePhoneNumber(country: string, platform: string, providerIndx = 0, retryDelay = 1000): Promise<ReservePhoneNumberRES> {
  console.log(`Reserving phone number for ${availableProviders[providerIndx]}...`);

  try {
    const url = `${mockServerUrl}/${availableProviders[providerIndx]}/reserve`;
    const res = await axios.post(url, { country, platform }, {
      timeout: requestTimeout,
    });

    const data: ReservePhoneNumberMockServerRES = res.data;
    return {
      ...data,
      provider: availableProviders[providerIndx],
    };
  } catch (e) {
    if (e instanceof AxiosError) {
      logRequestErrorInfo(e);

      const data: MockServerErrorRES = e.response?.data;
      const status = e.response?.status;

      if (status === 400) {
        throw new MockServerError(status, data.error, data.message);
      }

      if (providerIndx === availableProviders.length - 1) {
        return retryRequest(retryDelay, () => reservePhoneNumber(country, platform, 0, retryDelay * 2));
      }

      return reservePhoneNumber(country, platform, providerIndx + 1, retryDelay);
    } else {
      throw e;
    }
  }
}

export function handleError(err: unknown, reply: FastifyReply) {
  if (err instanceof MockServerError) {
    reply.status(err.status).send({
      error: err.error,
      message: err.message,
    });
  } else {
    console.error(err);
    reply.status(500).send({
      error: 'internal_server_error',
    });
  }
}

async function logRequestErrorInfo(e: AxiosError<MockServerErrorRES>) {
  const data = e.response?.data;
  const status = e.response?.status;

  if (e.code === 'ECONNABORTED') {
    console.error('Request failed due to timeout.');
  } else {
    console.error(`Request failed. Status: ${status}, error: ${data?.error}, message: ${data?.message}`);
  }
}

async function retryRequest<R>(retryDelay: number, request: () => R) {
  const retries = Math.log2(retryDelay / 1000);
  if (retries >= maxRetryCount) {
    throw new BadGatewayError();
  }
  console.log(`Retrying in ${retryDelay}ms...`);
  await wait(retryDelay);
  return request();
}

function wait(delay: number) {
  return new Promise(res => setTimeout(res, delay));
}
