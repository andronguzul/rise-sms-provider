import dotenv from 'dotenv';
import Fastify from 'fastify';
import { GetSmsCodeREQ, ReservePhoneNumberREQ } from './types';
import { getSmsCode, handleError, reservePhoneNumber } from './utils';

dotenv.config();

const port = process.env.PORT ? parseInt(process.env.PORT) : 8080;
const ordersProviders = new Map<string, string>();
const fastify = Fastify({ logger: true });

fastify.post<ReservePhoneNumberREQ>('/reserve', async function (request, reply) {
  try {
    const data = await reservePhoneNumber(request.body.country, request.body.platform);

    ordersProviders.set(data.orderId, data.provider);

    reply.send({
      orderId: data.orderId,
      phone: data.phone,
    });
  } catch (e) {
    handleError(e, reply);
  }
});

fastify.get<GetSmsCodeREQ>('/sms', async function (request, reply) {
  try {
    const { orderId } = request.query;

    const provider = ordersProviders.get(orderId);

    if (!provider) {
      await reply.code(404).send({ msg: 'Order does not exist' });
      return;
    }

    const data = await getSmsCode(orderId, provider);
    reply.send({
      smsCode: data.sms,
    });
  } catch (e) {
    handleError(e, reply);
  }
});

fastify.listen({ port }, function (err) {
  if (err) {
    fastify.log.error(err);
    process.exit(1);
  }
});
